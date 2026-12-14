use rusqlite::{Connection, OptionalExtension, Row, params};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::db::Db;
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    id: i64,
    title: String,
    content: String,
    /// Số giây tính từ 1/1/1970 (UTC).
    updated_at: i64,
}

#[derive(Debug, Deserialize)]
pub struct NoteInput {
    title: String,
    content: String,
}

// `async` để lệnh chạy ngoài luồng chính, không làm đứng cửa sổ khi DB chậm.

#[tauri::command(async)]
pub fn list_notes(db: State<'_, Db>) -> AppResult<Vec<Note>> {
    list(&db.conn())
}

#[tauri::command(async)]
pub fn create_note(db: State<'_, Db>, input: NoteInput) -> AppResult<Note> {
    create(&db.conn(), &input)
}

#[tauri::command(async)]
pub fn update_note(db: State<'_, Db>, id: i64, input: NoteInput) -> AppResult<Note> {
    update(&db.conn(), id, &input)
}

#[tauri::command(async)]
pub fn delete_note(db: State<'_, Db>, id: i64) -> AppResult<()> {
    delete(&db.conn(), id)
}

// Phần truy vấn tách riêng để test được mà không cần mở app.
// Luôn truyền dữ liệu qua `params!`, không ghép chuỗi vào câu SQL.

fn list(conn: &Connection) -> AppResult<Vec<Note>> {
    let mut stmt =
        conn.prepare("SELECT id, title, content, updated_at FROM notes ORDER BY id DESC")?;
    let notes = stmt.query_map([], from_row)?.collect::<Result<_, _>>()?;
    Ok(notes)
}

fn create(conn: &Connection, input: &NoteInput) -> AppResult<Note> {
    let note = conn.query_row(
        "INSERT INTO notes (title, content, updated_at)
         VALUES (?1, ?2, CAST(strftime('%s', 'now') AS INTEGER))
         RETURNING id, title, content, updated_at",
        params![valid_title(input)?, input.content.trim()],
        from_row,
    )?;
    Ok(note)
}

fn update(conn: &Connection, id: i64, input: &NoteInput) -> AppResult<Note> {
    conn.query_row(
        "UPDATE notes
         SET title = ?1, content = ?2, updated_at = CAST(strftime('%s', 'now') AS INTEGER)
         WHERE id = ?3
         RETURNING id, title, content, updated_at",
        params![valid_title(input)?, input.content.trim(), id],
        from_row,
    )
    .optional()?
    .ok_or_else(not_found)
}

fn delete(conn: &Connection, id: i64) -> AppResult<()> {
    match conn.execute("DELETE FROM notes WHERE id = ?1", params![id])? {
        0 => Err(not_found()),
        _ => Ok(()),
    }
}

fn from_row(row: &Row<'_>) -> rusqlite::Result<Note> {
    Ok(Note {
        id: row.get("id")?,
        title: row.get("title")?,
        content: row.get("content")?,
        updated_at: row.get("updated_at")?,
    })
}

fn valid_title(input: &NoteInput) -> AppResult<&str> {
    match input.title.trim() {
        "" => Err(AppError::InvalidInput("Vui lòng nhập tiêu đề.".into())),
        title => Ok(title),
    }
}

fn not_found() -> AppError {
    AppError::NotFound("Không tìm thấy ghi chú.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn input(title: &str, content: &str) -> NoteInput {
        NoteInput {
            title: title.into(),
            content: content.into(),
        }
    }

    #[test]
    fn creates_lists_updates_and_deletes() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();

        let first = create(&conn, &input("  Đi chợ ", "Mua rau")).unwrap();
        let second = create(&conn, &input("Học Rust", "")).unwrap();
        assert_eq!(first.title, "Đi chợ");
        assert!(first.updated_at > 0);

        let ids: Vec<_> = list(&conn).unwrap().iter().map(|note| note.id).collect();
        assert_eq!(ids, [second.id, first.id]);

        let updated = update(&conn, first.id, &input("Đi siêu thị", "Mua sữa")).unwrap();
        assert_eq!(updated.id, first.id);

        delete(&conn, second.id).unwrap();
        let notes = list(&conn).unwrap();
        assert_eq!(notes.len(), 1);
        assert_eq!(notes[0].title, "Đi siêu thị");
        assert_eq!(notes[0].content, "Mua sữa");
    }

    #[test]
    fn rejects_empty_title() {
        let db = Db::in_memory().unwrap();
        let result = create(&db.conn(), &input("   ", "nội dung"));
        assert!(matches!(result, Err(AppError::InvalidInput(_))));
    }

    #[test]
    fn reports_missing_note() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        let updated = update(&conn, 99, &input("a", ""));
        assert!(matches!(updated, Err(AppError::NotFound(_))));
        assert!(matches!(delete(&conn, 99), Err(AppError::NotFound(_))));
    }

    #[test]
    fn stores_sql_text_as_plain_data() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        let title = "'); DROP TABLE notes; --";
        create(&conn, &input(title, "")).unwrap();
        assert_eq!(list(&conn).unwrap()[0].title, title);
    }

    #[test]
    fn keeps_data_after_reopening() {
        let path = std::env::temp_dir().join(format!("hello-tauri-test-{}.db", std::process::id()));
        let _ = std::fs::remove_file(&path);
        create(&Db::open(&path).unwrap().conn(), &input("Còn đây", "")).unwrap();
        let count = list(&Db::open(&path).unwrap().conn()).unwrap().len();
        std::fs::remove_file(&path).unwrap();
        assert_eq!(count, 1);
    }
}

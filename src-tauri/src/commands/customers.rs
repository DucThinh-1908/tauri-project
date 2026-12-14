use rusqlite::{Connection, OptionalExtension, Row, params};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::db::Db;
use crate::error::{AppError, AppResult};

#[derive(Debug, PartialEq, Serialize)]
pub struct Customer {
    id: i64,
    name: String,
    /// Lưu dạng chữ để giữ số 0 ở đầu.
    phone: String,
    email: String,
}

#[derive(Debug, Deserialize)]
pub struct CustomerInput {
    name: String,
    phone: String,
    email: String,
}

#[tauri::command(async)]
pub fn list_customers(db: State<'_, Db>) -> AppResult<Vec<Customer>> {
    list(&db.conn())
}

#[tauri::command(async)]
pub fn create_customer(db: State<'_, Db>, input: CustomerInput) -> AppResult<Customer> {
    create(&db.conn(), &input)
}

#[tauri::command(async)]
pub fn update_customer(db: State<'_, Db>, id: i64, input: CustomerInput) -> AppResult<Customer> {
    update(&db.conn(), id, &input)
}

#[tauri::command(async)]
pub fn delete_customer(db: State<'_, Db>, id: i64) -> AppResult<()> {
    delete(&db.conn(), id)
}

fn list(conn: &Connection) -> AppResult<Vec<Customer>> {
    let mut stmt = conn.prepare("SELECT id, name, phone, email FROM customers ORDER BY id DESC")?;
    let rows = stmt.query_map([], from_row)?.collect::<Result<_, _>>()?;
    Ok(rows)
}

fn create(conn: &Connection, input: &CustomerInput) -> AppResult<Customer> {
    validate(input)?;
    let row = conn.query_row(
        "INSERT INTO customers (name, phone, email) VALUES (?1, ?2, ?3)
         RETURNING id, name, phone, email",
        params![input.name.trim(), input.phone.trim(), input.email.trim()],
        from_row,
    )?;
    Ok(row)
}

fn update(conn: &Connection, id: i64, input: &CustomerInput) -> AppResult<Customer> {
    validate(input)?;
    conn.query_row(
        "UPDATE customers SET name = ?1, phone = ?2, email = ?3 WHERE id = ?4
         RETURNING id, name, phone, email",
        params![
            input.name.trim(),
            input.phone.trim(),
            input.email.trim(),
            id
        ],
        from_row,
    )
    .optional()?
    .ok_or_else(not_found)
}

fn delete(conn: &Connection, id: i64) -> AppResult<()> {
    match conn.execute("DELETE FROM customers WHERE id = ?1", params![id])? {
        0 => Err(not_found()),
        _ => Ok(()),
    }
}

fn from_row(row: &Row<'_>) -> rusqlite::Result<Customer> {
    Ok(Customer {
        id: row.get("id")?,
        name: row.get("name")?,
        phone: row.get("phone")?,
        email: row.get("email")?,
    })
}

fn validate(input: &CustomerInput) -> AppResult<()> {
    if input.name.trim().is_empty() {
        return Err(AppError::InvalidInput(
            "Vui lòng nhập tên khách hàng.".into(),
        ));
    }
    let email = input.email.trim();
    if !email.is_empty() && !email.contains('@') {
        return Err(AppError::InvalidInput("Email không hợp lệ.".into()));
    }
    Ok(())
}

fn not_found() -> AppError {
    AppError::NotFound("Không tìm thấy khách hàng.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn customer(name: &str, phone: &str, email: &str) -> CustomerInput {
        CustomerInput {
            name: name.into(),
            phone: phone.into(),
            email: email.into(),
        }
    }

    fn sample() -> CustomerInput {
        customer("Khách A", "0900000000", "a@example.com")
    }

    #[test]
    fn creates_updates_lists_and_deletes() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        let first = create(&conn, &sample()).unwrap();
        assert_eq!(first.phone, "0900000000");
        let second = create(&conn, &customer("Khách B", "", "")).unwrap();

        let updated = update(&conn, first.id, &customer("Khách C", "0911111111", "")).unwrap();
        assert_eq!(list(&conn).unwrap(), [second, updated]);

        delete(&conn, first.id).unwrap();
        assert_eq!(list(&conn).unwrap().len(), 1);
    }

    #[test]
    fn rejects_invalid_input() {
        let db = Db::in_memory().unwrap();
        for input in [customer(" ", "", ""), customer("a", "", "khong-phai-email")] {
            assert!(matches!(
                create(&db.conn(), &input),
                Err(AppError::InvalidInput(_))
            ));
        }
    }

    #[test]
    fn reports_missing_customer() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        assert!(matches!(
            update(&conn, 99, &sample()),
            Err(AppError::NotFound(_))
        ));
        assert!(matches!(delete(&conn, 99), Err(AppError::NotFound(_))));
    }
}

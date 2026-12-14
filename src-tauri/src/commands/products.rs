use rusqlite::{Connection, OptionalExtension, Row, params};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::db::Db;
use crate::error::{AppError, AppResult};

#[derive(Debug, PartialEq, Serialize)]
pub struct Product {
    id: i64,
    name: String,
    /// Giá bán, tính bằng đồng.
    price: i64,
    /// Số lượng tồn kho.
    stock: i64,
}

#[derive(Debug, Deserialize)]
pub struct ProductInput {
    name: String,
    price: i64,
    stock: i64,
}

#[tauri::command(async)]
pub fn list_products(db: State<'_, Db>) -> AppResult<Vec<Product>> {
    list(&db.conn())
}

#[tauri::command(async)]
pub fn create_product(db: State<'_, Db>, input: ProductInput) -> AppResult<Product> {
    create(&db.conn(), &input)
}

#[tauri::command(async)]
pub fn update_product(db: State<'_, Db>, id: i64, input: ProductInput) -> AppResult<Product> {
    update(&db.conn(), id, &input)
}

#[tauri::command(async)]
pub fn delete_product(db: State<'_, Db>, id: i64) -> AppResult<()> {
    delete(&db.conn(), id)
}

fn list(conn: &Connection) -> AppResult<Vec<Product>> {
    let mut stmt = conn.prepare("SELECT id, name, price, stock FROM products ORDER BY id DESC")?;
    let rows = stmt.query_map([], from_row)?.collect::<Result<_, _>>()?;
    Ok(rows)
}

fn create(conn: &Connection, input: &ProductInput) -> AppResult<Product> {
    validate(input)?;
    let row = conn.query_row(
        "INSERT INTO products (name, price, stock) VALUES (?1, ?2, ?3)
         RETURNING id, name, price, stock",
        params![input.name.trim(), input.price, input.stock],
        from_row,
    )?;
    Ok(row)
}

fn update(conn: &Connection, id: i64, input: &ProductInput) -> AppResult<Product> {
    validate(input)?;
    conn.query_row(
        "UPDATE products SET name = ?1, price = ?2, stock = ?3 WHERE id = ?4
         RETURNING id, name, price, stock",
        params![input.name.trim(), input.price, input.stock, id],
        from_row,
    )
    .optional()?
    .ok_or_else(not_found)
}

fn delete(conn: &Connection, id: i64) -> AppResult<()> {
    match conn.execute("DELETE FROM products WHERE id = ?1", params![id])? {
        0 => Err(not_found()),
        _ => Ok(()),
    }
}

fn from_row(row: &Row<'_>) -> rusqlite::Result<Product> {
    Ok(Product {
        id: row.get("id")?,
        name: row.get("name")?,
        price: row.get("price")?,
        stock: row.get("stock")?,
    })
}

fn validate(input: &ProductInput) -> AppResult<()> {
    if input.name.trim().is_empty() {
        return Err(AppError::InvalidInput("Vui lòng nhập tên sản phẩm.".into()));
    }
    if input.price < 0 {
        return Err(AppError::InvalidInput("Giá không được âm.".into()));
    }
    if input.stock < 0 {
        return Err(AppError::InvalidInput("Tồn kho không được âm.".into()));
    }
    Ok(())
}

fn not_found() -> AppError {
    AppError::NotFound("Không tìm thấy sản phẩm.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn product(name: &str, price: i64, stock: i64) -> ProductInput {
        ProductInput {
            name: name.into(),
            price,
            stock,
        }
    }

    fn sample() -> ProductInput {
        product("Cà phê", 45_000, 10)
    }

    #[test]
    fn creates_updates_lists_and_deletes() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        let first = create(&conn, &sample()).unwrap();
        let second = create(&conn, &product("  Trà ", 30_000, 5)).unwrap();
        assert_eq!(second.name, "Trà");

        let updated = update(&conn, first.id, &product("Cà phê sữa", 50_000, 0)).unwrap();
        assert_eq!((updated.price, updated.stock), (50_000, 0));
        assert_eq!(list(&conn).unwrap(), [second, updated]);

        delete(&conn, first.id).unwrap();
        assert_eq!(list(&conn).unwrap().len(), 1);
    }

    #[test]
    fn rejects_invalid_input() {
        let db = Db::in_memory().unwrap();
        for input in [product(" ", 1, 1), product("a", -1, 1), product("a", 1, -1)] {
            assert!(matches!(
                create(&db.conn(), &input),
                Err(AppError::InvalidInput(_))
            ));
        }
    }

    #[test]
    fn reports_missing_product() {
        let db = Db::in_memory().unwrap();
        let conn = db.conn();
        assert!(matches!(
            update(&conn, 99, &sample()),
            Err(AppError::NotFound(_))
        ));
        assert!(matches!(delete(&conn, 99), Err(AppError::NotFound(_))));
    }
}

use crate::error::{AppError, AppResult};

#[tauri::command]
pub fn greet(name: &str) -> AppResult<String> {
    let name = name.trim();
    if name.is_empty() {
        return Err(AppError::InvalidInput("Vui lòng nhập tên.".into()));
    }
    Ok(format!("Xin chào {name}, lời chào từ Rust!"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_with_trimmed_name() {
        assert_eq!(
            greet("  Thế giới ").unwrap(),
            "Xin chào Thế giới, lời chào từ Rust!"
        );
    }

    #[test]
    fn rejects_empty_name() {
        assert!(matches!(greet("   "), Err(AppError::InvalidInput(_))));
    }
}

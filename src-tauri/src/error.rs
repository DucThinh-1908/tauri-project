use serde::{Serialize, Serializer};

/// Lỗi chung của app. Giao diện nhận được nội dung lỗi dưới dạng chuỗi.
#[derive(Debug)]
pub enum AppError {
    InvalidInput(String),
    NotFound(String),
    Database(rusqlite::Error),
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::InvalidInput(message) | Self::NotFound(message) => write!(f, "{message}"),
            Self::Database(error) => write!(f, "Lỗi cơ sở dữ liệu: {error}"),
        }
    }
}

impl std::error::Error for AppError {}

/// Cho phép dùng `?` với các hàm của rusqlite.
impl From<rusqlite::Error> for AppError {
    fn from(error: rusqlite::Error) -> Self {
        Self::Database(error)
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;

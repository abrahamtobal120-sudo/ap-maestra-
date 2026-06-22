// Punto de entrada del binario de escritorio. La lógica vive en lib.rs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    zentrix_app_hub_lib::run()
}

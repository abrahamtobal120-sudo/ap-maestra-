use tauri::{WebviewUrl, WebviewWindowBuilder};

// La ventana principal de Zentrix App Hub.
//
// Si se compila con la variable ZENTRIX_URL definida, la app carga esa URL
// privada (recomendado: el backend sirve la app madre + /api + /apps en el
// mismo origen, por lo que las mini apps se abren dentro de la MISMA ventana
// y aparecen nuevas sin reinstalar el DMG).
//
//   ZENTRIX_URL=https://apps.miempresa.com npm run build
//
// Si no se define, carga el frontend empaquetado (web/dist) en modo local.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let window_url = match option_env!("ZENTRIX_URL") {
                Some(url) if !url.is_empty() => {
                    WebviewUrl::External(url.parse().expect("ZENTRIX_URL inválida"))
                }
                _ => WebviewUrl::App("index.html".into()),
            };

            WebviewWindowBuilder::new(app, "main", window_url)
                .title("Zentrix App Hub")
                .inner_size(1280.0, 832.0)
                .min_inner_size(420.0, 640.0)
                .center()
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar Zentrix App Hub");
}

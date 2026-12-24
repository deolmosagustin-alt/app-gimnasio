package com.agustin.fitness;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    // Un toque en un widget que abre la app para hacer algo (ModusWidget.intento).
    static final String ACCION_WIDGET = "com.agustin.fitness.WIDGET";

    // EL ARRANQUE SIN PANTALLA NEGRA (10/12, pedido: "que no haya una pantalla
    // en negro fea; la pantalla de carga, una transición y recién ahí la
    // app"): el splash de Android (la mancuerna) se queda hasta que el
    // WebView muestra la página, que arranca con la misma mancuerna en el
    // mismo lugar (#arranque en index.html) y la saca con una transición
    // cuando la app está dibujada. Antes el splash se iba enseguida y,
    // mientras bajaba la página, se veía la ventana vacía. Tope: 8 s.
    private volatile boolean paginaVisible = false;
    private long inicioArranque = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        inicioArranque = SystemClock.uptimeMillis();
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        splash.setKeepOnScreenCondition(() -> !paginaVisible && SystemClock.uptimeMillis() - inicioArranque < 8000);
        // Sin desvanecido (21/12): la página ya muestra la misma mancuerna en
        // el mismo lugar, así que el splash se saca de una. Con el desvanecido
        // de Android la mancuerna se apagaba y volvía a aparecer (filmado en el
        // emulador: medio segundo sin mancuerna).
        splash.setOnExitAnimationListener((vista) -> vista.remove());
        registerPlugin(RestTimerPlugin.class);
        registerPlugin(TodayWidgetPlugin.class);
        super.onCreate(savedInstanceState);

        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) { paginaVisible = true; }

            @Override
            public void onPageLoaded(WebView view) { paginaVisible = true; }

            @Override
            public void onReceivedError(WebView view) { paginaVisible = true; }
        });

        WebView webView = getBridge().getWebView();
        // Fondo oscuro desde el primer frame — elimina el flash blanco
        webView.setBackgroundColor(Color.parseColor("#0a0a0f"));
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        // El permiso de las notificaciones ya no se pide al abrir: lo pide la
        // web cuando hace falta (al iniciar una sesión o prender un
        // recordatorio, ver pedirPermisoDeAvisos en App.jsx), con el motivo a
        // la vista. Pedirlo acá salía antes de ver la app, sin explicar para qué.
        abrirLinkDeLaApp(getIntent());
        accionDeWidget(getIntent());
        avisoTocado(getIntent());
    }

    // El descanso cambia de formato al salir de la app, abrir Recientes o apagarse la
    // pantalla, y al volver (Android 10+; el cambio sólo existe en Android 16).
    @Override
    public void onTopResumedActivityChanged(boolean arriba) {
        super.onTopResumedActivityChanged(arriba);
        Descanso.adelante(getApplicationContext(), arriba);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        abrirLinkDeLaApp(intent);
        accionDeWidget(intent);
        avisoTocado(intent);
    }

    // "Empezar" en el widget del día, o un widget que lleva a una parte de la
    // app (modusfit://widget/iniciar?fecha=…&key=…, /rutina, /suplementos): se
    // le pasa a la web por el plugin de los widgets, que lo guarda hasta que
    // la web lo escuche (al abrir en frío todavía no cargó).
    private void accionDeWidget(Intent intent) {
        if (intent == null || !ACCION_WIDGET.equals(intent.getAction())) return;
        Uri uri = intent.getData();
        intent.setAction(null); // un giro de pantalla no lo repite
        if (uri == null || !"modusfit".equals(uri.getScheme()) || uri.getLastPathSegment() == null) return;
        try {
            PluginHandle h = getBridge().getPlugin("TodayWidget");
            if (h != null && h.getInstance() instanceof TodayWidgetPlugin) {
                ((TodayWidgetPlugin) h.getInstance()).accion(uri.getLastPathSegment(), uri.getQueryParameter("key"), uri.getQueryParameter("fecha"));
            }
        } catch (Exception e) { /* se abre la app y nada más */ }
    }

    // Un cartel (Avisos.java) o su botón. Reabrir la app desde las recientes
    // trae el mismo intent: no puede volver a iniciar la sesión.
    private void avisoTocado(Intent intent) {
        if (intent == null || !Avisos.TOCADO.equals(intent.getAction())) return;
        Uri uri = intent.getData();
        intent.setAction(null);
        if (uri == null || uri.getPathSegments().size() < 2 || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        try {
            int id = Integer.parseInt(uri.getPathSegments().get(0));
            // El botón no cierra el aviso solo.
            androidx.core.app.NotificationManagerCompat.from(this).cancel(id);
            PluginHandle h = getBridge().getPlugin("RestTimerNotification");
            if (h != null && h.getInstance() instanceof RestTimerPlugin) {
                ((RestTimerPlugin) h.getInstance()).avisoTocado(id, uri.getPathSegments().get(1), intent.getStringExtra("ir"), intent.getStringExtra("dayKey"));
            }
        } catch (Exception e) { /* se abre la app y nada más */ }
    }

    // Los links de la app (el QR de un amigo, una rutina compartida): Android
    // abre la app (App Links, ver AndroidManifest) y Capacitor carga la página
    // de inicio igual; acá se le pasa el link entero a la web, que lo lee del
    // "#" (al arrancar, o con el evento hashchange si la app ya estaba abierta).
    private void abrirLinkDeLaApp(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
        Uri uri = intent.getData();
        if (uri == null || !"https".equals(uri.getScheme()) || !"app-gimnasio-two.vercel.app".equals(uri.getHost())) return;
        String fragmento = uri.getEncodedFragment();
        if (fragmento == null || fragmento.isEmpty()) return;
        WebView webView = getBridge().getWebView();
        webView.post(() -> webView.loadUrl(uri.toString()));
    }
}
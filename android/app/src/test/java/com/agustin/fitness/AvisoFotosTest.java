package com.agustin.fitness;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.ContextThemeWrapper;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;
import androidx.test.core.app.ApplicationProvider;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Las notificaciones sin emulador: las publica Descanso, y la plantilla del
 * propio Android (33 y 36) les pone el ícono, la cabecera y los márgenes. Con
 * WIDGETS_FOTOS=<carpeta> deja los PNG.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {33, 36}, qualifiers = "es-rUS-w411dp-h891dp-xxhdpi")
public class AvisoFotosTest {
    private Context ctx;
    private String carpeta;
    static final int DIA = 0xFF4FA08F, LILA = 0xFF8D79C9, NARANJA = 0xFFD08A4E;

    @Before public void antes() {
        ctx = ApplicationProvider.getApplicationContext();
        carpeta = System.getenv("WIDGETS_FOTOS");
        Aviso.configurar(ctx, true, "siempre", true);
        Aviso.enVivoDePrueba = true;
        android.os.SystemClock.setCurrentTimeMillis(System.currentTimeMillis());
        Shadows.shadowOf((android.app.Application) ctx).grantPermissions(android.Manifest.permission.POST_NOTIFICATIONS);
    }
    @After public void despues() { Aviso.enVivoDePrueba = null; }

    static JSONObject descanso(String estado, int color) throws Exception {
        long ahora = System.currentTimeMillis();
        return new JSONObject().put("id", "x").put("estado", estado).put("color", color).put("duracion", 120).put("restante", 47)
                .put("fin", ahora + ("fin".equals(estado) ? -12000 : 84000))
                .put("titulo", "Press banca").put("cuerpo", "").put("subtitulo", "Descanso").put("tituloFin", "Terminó el descanso")
                .put("cuerpoFin", "Te toca Press banca. Meta 8 × 82,5 kg.").put("detalle", "Meta 8 × 82,5 kg\nSerie 3 de 4\nDescanso de 2:00\nTermina a las 18:42").put("detalleFin", "Descansaste 2:00");
    }

    static JSONObject cartel(String tipo) throws Exception {
        JSONObject d = new JSONObject().put("tipo", tipo);
        switch (tipo) {
            case "recordatorio": return d.put("color", NARANJA).put("titulo", "Hoy toca Empuje").put("corto", "5 ejercicios, unos 60 min").put("arriba", "Hoy toca").put("grande", "Empuje").put("abajo", "5 ejercicios, unos 60 minutos. Lo hiciste hace 4 días.").put("n", 5).put("boton", "Iniciar sesión");
            case "semana": return d.put("color", AvisoDibujo.AZUL).put("titulo", "Cerró tu semana").put("corto", "3 de 4 días, 2 récords").put("arriba", "Cerró tu semana").put("grande", "3 de 4 días").put("abajo", "12.480 kg, 2 récords").put("n", 3).put("dias", new JSONArray(new int[]{NARANJA, 0, DIA, 0, LILA, 0, 0})).put("boton", "Ver la semana");
            case "mes": return d.put("color", AvisoDibujo.AZUL).put("titulo", "Cerró diciembre").put("corto", "14 días, 5 récords").put("arriba", "Cerró").put("grande", "Diciembre").put("abajo", "14 días, 58 toneladas y 5 récords").put("n", 14).put("primero", 1).put("total", 31).put("mes", new JSONArray(new int[]{1, 3, 5, 8, 9, 11, 14, 16, 18, 21, 22, 25, 28, 30})).put("boton", "Ver el mes");
            case "record": return d.put("color", AvisoDibujo.ORO).put("titulo", "Récord en Press banca").put("corto", "3 × 102,5 kg").put("arriba", "Récord en Press banca").put("grande", "3 × 102,5 kg").put("abajo", "2,5 kg más que el anterior").put("boton", "Compartir");
            case "llego": return d.put("color", AvisoDibujo.VIOLETA).put("titulo", "Martina empezó a entrenar").put("corto", "Pierna, desde las 18:42").put("arriba", "Empezó a entrenar").put("grande", "Martina").put("abajo", "Pierna, desde las 18:42").put("quien", "Martina").put("boton", "Mandarle un aplauso");
            case "reto": return d.put("color", AvisoDibujo.VIOLETA).put("titulo", "Bruno te retó").put("corto", "Superá 8 × 80 kg en Press banca").put("arriba", "Bruno te retó").put("grande", "8 × 80 kg").put("abajo", "En Press banca, antes del domingo").put("quien", "Bruno").put("boton", "Ver el reto");
            default: return d.put("color", AvisoDibujo.VIOLETA).put("titulo", "Martina te pasó en pecho").put("corto", "Oro 2 contra tu Oro 1").put("arriba", "Martina te pasó en").put("grande", "Pecho").put("abajo", "Oro 2 contra tu Oro 1").put("quien", "Martina").put("boton", "Ver qué te falta");
        }
    }
    static final String[] CARTELES = {"recordatorio", "semana", "mes", "record", "llego", "reto", "paso"};

    private Notification armar(JSONObject d) {
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, Descanso.CANAL_CORRE).setSmallIcon(Descanso.iconoChico(ctx));
        Aviso.cartel(ctx, b, d, (a, i) -> android.app.PendingIntent.getActivity(ctx, i, new android.content.Intent(ctx, MainActivity.class), android.app.PendingIntent.FLAG_IMMUTABLE));
        return b.build();
    }

    private Notification publicada(JSONObject e) {
        Descanso.publicar(ctx, e, false);
        return Shadows.shadowOf(ctx.getSystemService(NotificationManager.class)).getNotification(Descanso.ID);
    }

    /** La tarjeta del panel: el fondo y las esquinas del sistema, con su plantilla adentro. */
    private void foto(String nombre, Notification n, boolean oscuro) throws Exception {
        RuntimeEnvironment.setQualifiers(oscuro ? "+night" : "+notnight");
        Context t = new ContextThemeWrapper(ctx, android.R.style.Theme_DeviceDefault_DayNight);
        // El reloj de Robolectric está quieto: sin esto, los de la plantilla salen corridos.
        android.os.SystemClock.setCurrentTimeMillis(System.currentTimeMillis());
        for (boolean grande : new boolean[]{false, true}) {
            Notification.Builder b = Notification.Builder.recoverBuilder(t, n);
            RemoteViews rv = grande ? b.createBigContentView() : b.createContentView();
            assertNotNull(nombre, rv);
            FrameLayout caja = new FrameLayout(t);
            GradientDrawable f = new GradientDrawable();
            f.setColor(oscuro ? 0xFF2A2B30 : 0xFFF6F6FA);
            f.setCornerRadius(28 * t.getResources().getDisplayMetrics().density);
            caja.setBackground(f);
            View v = rv.apply(t, caja);
            caja.addView(v);
            float d = t.getResources().getDisplayMetrics().density;
            int w = Math.round((t.getResources().getConfiguration().screenWidthDp - 32) * d);
            caja.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(Math.round(400 * d), View.MeasureSpec.AT_MOST));
            caja.layout(0, 0, w, caja.getMeasuredHeight());
            if (carpeta == null) continue;
            Bitmap bmp = Bitmap.createBitmap(w, caja.getMeasuredHeight(), Bitmap.Config.ARGB_8888);
            caja.draw(new Canvas(bmp));
            new File(carpeta).mkdirs();
            try (FileOutputStream o = new FileOutputStream(new File(carpeta, "aviso-" + Build.VERSION.SDK_INT + (oscuro ? "" : "c") + "-" + nombre + (grande ? "-abierta" : "-cerrada") + ".png"))) { bmp.compress(Bitmap.CompressFormat.PNG, 100, o); }
        }
    }

    @Test public void todas() throws Exception {
        for (boolean oscuro : new boolean[]{true, false}) {
            for (String e : new String[]{"corre", "pausa", "fin"}) foto("descanso-" + e, publicada(descanso(e, DIA)), oscuro);
            for (String c : CARTELES) foto(c, armar(cartel(c)), oscuro);
        }
        foto("descanso-lila", publicada(descanso("corre", LILA)), true);
        foto("descanso-naranja", publicada(descanso("corre", NARANJA)), true);
        // Android 16 con las Live Updates apagadas: el diseño entero, sin el chip.
        Aviso.enVivoDePrueba = false;
        for (String e : new String[]{"corre", "pausa"}) foto("sinchip-" + e, publicada(descanso(e, DIA)), true);
        // Cómo sale hoy, para comparar.
        Aviso.configurar(ctx, false, "siempre", true);
        for (String e : new String[]{"corre", "pausa", "fin"}) foto("hoy-" + e, publicada(descanso(e, DIA)), true);
    }

    /** Un teléfono angosto, con nombres largos. */
    @Test @Config(sdk = 33, qualifiers = "es-rUS-w320dp-h640dp-xhdpi") public void angosto() throws Exception {
        for (String e : new String[]{"corre", "pausa", "fin"}) {
            JSONObject d = descanso(e, LILA).put("titulo", "Elevaciones laterales con mancuernas").put("detalle", "Récord 12 × 112,75 lb\nSerie 3 de 10").put("restante", 605);
            if ("fin".equals(e)) d.put("fin", System.currentTimeMillis() - 754000);
            foto("angosto-" + e, publicada(d), true);
        }
        foto("angosto-dia", armar(cartel("recordatorio").put("grande", "Espalda, hombros y bíceps").put("titulo", "Hoy toca Espalda, hombros y bíceps").put("n", 9)), true);
        foto("angosto-mes", armar(cartel("mes").put("grande", "Septiembre").put("primero", 6)), true);
        foto("angosto-reto", armar(cartel("reto").put("arriba", "Maximiliano te retó").put("grande", "12 × 112,75 lb").put("abajo", "En Elevaciones laterales con mancuernas, antes del domingo")), true);
    }

    /** Lo que no puede fallar: el peso, la tinta que se lee y que las Live Updates sigan siéndolo. */
    @Test public void limites() throws Exception {
        for (int c : new int[]{DIA, LILA, NARANJA, 0xFF000000, 0xFFFFFFFF, 0xFF1D4ED8, 0xFFDC2626, 0xFFFACC15, AvisoDibujo.VIOLETA, AvisoDibujo.ORO})
            assertTrue(Integer.toHexString(c), AvisoDibujo.contraste(AvisoDibujo.fondo(c), WidgetDibujo.NEGRO) >= 6.9);
        for (float w : new float[]{220, 279, 311, 380}) {
            for (String e : new String[]{"corre", "pausa", "fin"}) for (boolean g : new boolean[]{false, true}) {
                JSONObject largo = descanso(e, DIA).put("titulo", "Elevaciones laterales con mancuernas sentado").put("detalle", "Récord 12 × 112,75 lb\nSerie 3 de 4");
                assertTrue(AvisoDibujo.descanso(ctx, largo, g, w).bmp.getByteCount() < 2_000_000);
                AvisoDibujo.descanso(ctx, new JSONObject().put("estado", e), g, w);
            }
            for (String t : CARTELES) { AvisoDibujo.cartel(ctx, cartel(t), true, w); AvisoDibujo.cartel(ctx, new JSONObject().put("tipo", t), true, w); }
        }
        assertEquals("cerrado, el ▶ también inicia", "iniciar", AvisoDibujo.cartel(ctx, cartel("recordatorio").put("accion", "iniciar"), false, 260).acciones[0]);
        Notification n = publicada(descanso("corre", DIA));
        assertEquals("Press banca", n.extras.getString(Notification.EXTRA_TITLE));
        assertTrue((n.flags & Notification.FLAG_ONGOING_EVENT) != 0);
        if (Build.VERSION.SDK_INT >= 36) assertEquals("en Android 16 corre como Live Update", null, n.contentView);
        else assertNotNull(n.contentView);
        assertNotNull("terminado, con el diseño", publicada(descanso("fin", DIA)).contentView);
        Aviso.configurar(ctx, true, "afuera", true);
        android.app.NotificationManager nm = ctx.getSystemService(android.app.NotificationManager.class);
        for (String e : new String[]{"corre", "pausa"}) {
            Descanso.guardar(ctx, descanso(e, DIA));
            Descanso.enPrimerPlano = true;
            assertNotNull("con la app a la vista, el diseño", publicada(descanso(e, DIA)).contentView);
            for (boolean adentro : new boolean[]{false, true}) {
                Descanso.enPrimerPlano = adentro;
                if (adentro) Descanso.repintar(ctx); else Descanso.aplicar(ctx, Descanso.REVISAR);
                Notification r = nm.getActiveNotifications()[0].getNotification();
                assertEquals("una sola notificación", 1, nm.getActiveNotifications().length);
                assertEquals("afuera, la de Android", adentro || android.os.Build.VERSION.SDK_INT < 36, r.contentView != null);
                assertTrue("sin sonar", (r.flags & Notification.FLAG_ONLY_ALERT_ONCE) != 0);
            }
        }
        String[] mc = AvisoDibujo.metaYCuenta(new JSONObject().put("cuerpo", "").put("detalle", "Serie 3 de 4\nDescanso de 2:00\nTermina a las 18:30"));
        assertEquals("sin meta", "", mc[0]);
        assertEquals("3/4", mc[1]);
        if (android.os.Build.VERSION.SDK_INT >= 36) {
            for (String cuenta : new String[]{null, "1/1", "5/4", "3/40"}) assertEquals(null, Aviso.series(ctx, cuenta, DIA, false));
            assertNotNull(Aviso.series(ctx, "1/4", DIA, true));
        }
        nm.cancelAll();
        Descanso.repintar(ctx);
        assertEquals("si la sacaste, no vuelve", 0, nm.getActiveNotifications().length);
        Descanso.guardar(ctx, null);
        Descanso.enPrimerPlano = false;
        Aviso.configurar(ctx, true, "nunca", true);
        assertNotNull("sin chip, el diseño también en Android 16", publicada(descanso("corre", DIA)).contentView);
        Aviso.configurar(ctx, false, "nunca", true);
        assertEquals("apagado, como siempre", null, publicada(descanso("fin", DIA)).contentView);
    }
}

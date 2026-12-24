package com.agustin.fitness;

import android.app.PendingIntent;
import android.content.Context;
import android.os.Build;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;

import org.json.JSONObject;

/**
 * Mete los dibujos de AvisoDibujo en una notificación. El sistema pone siempre
 * lo suyo alrededor (el ícono, la hora, la flecha): desde Android 12 ninguna
 * app ocupa la tarjeta entera, salvo las que reproducen audio.
 */
final class Aviso {
    private Aviso() {}

    // Los interruptores del descanso. Los manda la app (DISENO_AVISOS en
    // src/avisos.js, por RestTimerPlugin.configurar) y quedan guardados: así
    // se cambian sin un APK nuevo. Sin configurar, todo sale como siempre.
    private static android.content.SharedPreferences ajustes(Context c) { return c.getSharedPreferences("modusfit_diseno", Context.MODE_PRIVATE); }

    static void configurar(Context c, boolean descanso, String chip) {
        ajustes(c).edit().putBoolean("descanso", descanso).putString("cuando", chip).commit();
    }

    /** El descanso con diseño. */
    static boolean diseno(Context c) { return ajustes(c).getBoolean("descanso", false); }
    /**
     * En Android 16, cuándo va la del sistema con su chip, que queda primera en la
     * pantalla bloqueada: "siempre", "nunca" o "afuera" (sin la app a la vista). No hay
     * uno de "sólo bloqueado": Android congela la app a los pocos segundos de salir y el
     * aviso de que se apagó la pantalla no llega (medido el 24/12 en el emulador).
     */
    static boolean chip(Context c) {
        String cuando = ajustes(c).getString("cuando", "nunca");
        return "siempre".equals(cuando) || ("afuera".equals(cuando) && !Descanso.enPrimerPlano);
    }

    interface Intentos { PendingIntent de(String accion, int lugar); }

    /** El ancho que le queda a la vista propia, en dp: la pantalla menos los márgenes del panel y de la plantilla (cerrada, la flecha le saca más). */
    static float ancho(Context c, boolean grande) {
        int pantalla = c.getResources().getConfiguration().screenWidthDp;
        return Math.max(160, Math.min(pantalla, 480) - 32 - 52 - (grande ? 16 : 56));
    }

    static RemoteViews vista(Context c, WidgetDibujo.Plano p, boolean grande, String dice, Intentos in) {
        RemoteViews v = new RemoteViews(c.getPackageName(), grande ? R.layout.aviso_grande : R.layout.aviso_chica);
        v.setImageViewBitmap(R.id.av_img, p.bmp);
        v.setContentDescription(R.id.av_img, dice);
        if (p.crono) {
            float d = c.getResources().getDisplayMetrics().density;
            v.setViewVisibility(R.id.av_reloj, View.VISIBLE);
            v.setChronometer(R.id.av_reloj, SystemClock.elapsedRealtime() + p.cronoBase, p.cronoFormato, true);
            v.setChronometerCountDown(R.id.av_reloj, p.cronoBaja);
            v.setTextColor(R.id.av_reloj, p.cronoColor);
            // En dp y no en sp: con la letra grande del sistema se saldría de la placa.
            v.setTextViewTextSize(R.id.av_reloj, TypedValue.COMPLEX_UNIT_DIP, p.cronoTam);
            v.setViewPadding(R.id.av_reloj, Math.round(p.cl * d), Math.round(p.ct * d), 0, 0);
        }
        int[] zonas = grande ? new int[]{R.id.av_b0, R.id.av_b1, R.id.av_b2} : new int[]{R.id.av_b0};
        int n = p.cols[0];
        for (int i = 0; i < zonas.length; i++) {
            boolean va = p.acciones[i] != null && (i == 0 || (i == 1 ? n > 2 : n > 1));
            v.setViewVisibility(zonas[i], va ? View.VISIBLE : View.GONE);
            if (!va) continue;
            v.setOnClickPendingIntent(zonas[i], in.de(p.acciones[i], i));
            v.setContentDescription(zonas[i], p.rotulos[i]);
        }
        return v;
    }

    private static void poner(NotificationCompat.Builder b, RemoteViews chica, RemoteViews grande) {
        b.setStyle(new NotificationCompat.DecoratedCustomViewStyle())
                .setCustomContentView(chica).setCustomHeadsUpContentView(chica).setCustomBigContentView(grande);
    }

    /** El descanso: el título y el texto de siempre quedan puestos para el reloj, el auto y el lector. */
    static void descanso(Context c, NotificationCompat.Builder b, JSONObject e, String dice, Intentos in) {
        poner(b, vista(c, AvisoDibujo.descanso(c, e, false, ancho(c, false)), false, dice, in), vista(c, AvisoDibujo.descanso(c, e, true, ancho(c, true)), true, dice, in));
        // La hora de la cabecera repetiría el reloj.
        b.setShowWhen(false).setUsesChronometer(false);
    }

    static void cartel(Context c, NotificationCompat.Builder b, JSONObject d, Intentos in) {
        String dice = d.optString("titulo") + ". " + d.optString("corto", d.optString("abajo"));
        b.setContentTitle(d.optString("titulo")).setContentText(d.optString("corto", d.optString("abajo"))).setColor(d.optInt("color"));
        poner(b, vista(c, AvisoDibujo.cartel(c, d, false, ancho(c, false)), false, dice, in), vista(c, AvisoDibujo.cartel(c, d, true, ancho(c, true)), true, dice, in));
    }

    /**
     * Android 16 con las Live Updates permitidas: mientras corre o está en
     * pausa va la del sistema, que da el chip de la barra y la pantalla
     * bloqueada y no acepta vistas propias. En lo demás, el diseño propio.
     */
    static boolean conDiseno(Context c, String estado) {
        return diseno(c) && ("fin".equals(estado) || !chip(c) || !enVivo(c));
    }

    /** Sólo para las pruebas: Robolectric no sabe si están permitidas. */
    static Boolean enVivoDePrueba = null;

    static boolean enVivo(Context c) {
        if (Build.VERSION.SDK_INT < 36) return false;
        if (enVivoDePrueba != null) return enVivoDePrueba;
        try {
            android.app.NotificationManager m = c.getSystemService(android.app.NotificationManager.class);
            return (Boolean) android.app.NotificationManager.class.getMethod("canPostPromotedNotifications").invoke(m);
        } catch (Throwable t) { return true; }
    }
}

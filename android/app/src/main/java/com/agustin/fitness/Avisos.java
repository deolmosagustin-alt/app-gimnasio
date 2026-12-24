package com.agustin.fitness;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONObject;

/**
 * LOS CARTELES (plugin v17): el recordatorio, los resúmenes y los avisos de
 * Social con el diseño de AvisoDibujo. La app manda cada uno ya escrito (ver
 * src/avisos.js); acá se publica en el momento o se guarda con su alarma.
 * Android borra las alarmas al reiniciar: lo guardado las repone
 * (AvisosReceiver). Cada uno lleva `caduca`: pasada esa hora ya no se muestra
 * ("Hoy toca Empuje" no puede salir mañana).
 */
final class Avisos {
    private Avisos() {}

    private static final String TAG = "Avisos", GUARDADOS = "modusfit_avisos";
    static final String TOCADO = "com.agustin.fitness.AVISO", SALE = "com.agustin.fitness.aviso.SALE";

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(GUARDADOS, Context.MODE_PRIVATE); }

    /** d: lo que dibuja AvisoDibujo.cartel, más id, canal, cuando, caduca, ir, dayKey y accion. */
    static void poner(Context c, JSONObject d) {
        int id = d.optInt("id");
        if (id == 0) return;
        if (d.optLong("cuando", 0) <= System.currentTimeMillis()) { publicar(c, d); return; }
        prefs(c).edit().putString(String.valueOf(id), d.toString()).commit();
        alarma(c, id, d.optLong("cuando"));
    }

    /** Fuera el programado y, si ya salió, el que se ve. */
    static void quitar(Context c, int id) {
        prefs(c).edit().remove(String.valueOf(id)).commit();
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am != null) am.cancel(alSalir(c, id));
        try { NotificationManagerCompat.from(c).cancel(id); } catch (SecurityException ignored) { }
    }

    /** Llegó la hora. */
    static void sale(Context c, int id) {
        String s = prefs(c).getString(String.valueOf(id), null);
        if (s == null) return;
        prefs(c).edit().remove(String.valueOf(id)).commit();
        try {
            JSONObject d = new JSONObject(s);
            if (d.optLong("caduca", Long.MAX_VALUE) > System.currentTimeMillis()) publicar(c, d);
        } catch (Exception e) { Log.w(TAG, "Aviso ilegible: " + e); }
    }

    /** Después de reiniciar o de actualizar la app: las alarmas de nuevo, y lo que debió salir mientras tanto. */
    static void reponer(Context c) {
        long ahora = System.currentTimeMillis();
        for (java.util.Map.Entry<String, ?> x : prefs(c).getAll().entrySet()) {
            try {
                int id = Integer.parseInt(x.getKey());
                long cuando = new JSONObject(String.valueOf(x.getValue())).optLong("cuando");
                if (cuando <= ahora) sale(c, id); else alarma(c, id, cuando);
            } catch (Exception e) { prefs(c).edit().remove(x.getKey()).commit(); }
        }
    }

    private static PendingIntent alSalir(Context c, int id) {
        Intent i = new Intent(c, AvisosReceiver.class).setAction(SALE).setData(Uri.parse("modusfit://aviso/" + id));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void alarma(Context c, int id, long cuando) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        PendingIntent pi = alSalir(c, id);
        try {
            if (Descanso.alarmasExactas(c)) { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi); return; }
        } catch (SecurityException ignored) { /* se la sacaron recién */ }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi);
    }

    /** Los mismos canales que crea la app, por si el aviso sale antes de abrirla. */
    private static void canal(Context c, String id) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null || m.getNotificationChannel(id) != null) return;
        boolean rec = id.contains("reminder"), social = id.contains("social");
        NotificationChannel n = new NotificationChannel(id, rec ? "Recordatorio de entrenamiento" : social ? "Avisos de Social" : "Resumen semanal",
                rec ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
        n.enableVibration(!social);
        m.createNotificationChannel(n);
    }

    /** El toque abre la app y le dice qué se tocó (MainActivity.avisoTocado). */
    private static PendingIntent alTocar(Context c, JSONObject d, String accion) {
        Intent i = new Intent(c, MainActivity.class).setAction(TOCADO)
                .setData(Uri.parse("modusfit://aviso/" + d.optInt("id") + "/" + accion))
                .putExtra("ir", d.optString("ir")).putExtra("dayKey", d.optString("dayKey"))
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationCompat.Builder base(Context c, JSONObject d, String canal) {
        String texto = d.optString("corto", d.optString("abajo"));
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, canal)
                .setSmallIcon(Descanso.iconoChico(c)).setColor(d.optInt("color"))
                .setContentTitle(d.optString("titulo")).setContentText(texto)
                .setContentIntent(alTocar(c, d, "tap")).setAutoCancel(true);
        if (canal.contains("reminder")) b.setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER);
        if (canal.contains("social")) b.setGroup("modusfit-social").setCategory(NotificationCompat.CATEGORY_SOCIAL);
        return b;
    }

    static void publicar(Context c, JSONObject d) {
        String canal = d.optString("canal", "modusfit-recap-v1");
        canal(c, canal);
        NotificationCompat.Builder b = base(c, d, canal);
        PendingIntent boton = alTocar(c, d, d.optString("accion", "tap"));
        try {
            Aviso.cartel(c, b, d, (accion, i) -> boton);
            b.extend(new NotificationCompat.WearableExtender().addAction(new NotificationCompat.Action.Builder(0, d.optString("boton"), boton).build()));
        } catch (Throwable t) {
            // El dibujo falló: la de siempre, que el aviso no se pierda.
            Log.w(TAG, "Sin diseño: " + t);
            b = base(c, d, canal).addAction(0, d.optString("boton"), boton);
        }
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                    || c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
                NotificationManagerCompat.from(c).notify(d.optInt("id"), b.build());
        } catch (SecurityException ignored) { }
    }
}

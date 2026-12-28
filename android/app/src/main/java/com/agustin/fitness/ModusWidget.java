package com.agustin.fitness;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

/**
 * La base de los widgets de Modus Fit. Cada uno es una imagen que dibuja
 * WidgetDibujo con el último estado que mandó la app, más unas zonas
 * transparentes encima (lo que se toca) y, en el descanso, un reloj en vivo.
 * Los proveedores son clases vacías: qué dibuja cada uno está en TABLA.
 */
public abstract class ModusWidget extends AppWidgetProvider {
    // Los cinco widgets del menú (22/12/2026): TodayWidgetProvider (Hoy),
    // DescansoFilaWidget, SupFilaWidget, WeekWidgetProvider (La semana) y
    // KettleWidget; cada uno cambia de dibujo con su tamaño. Los otros diez
    // salieron del menú (hide_from_picker) pero siguen vivos: si se saca un
    // proveedor, Android borra de la pantalla de inicio los que la persona ya
    // había puesto. Dibujan el nuevo que más se
    // les parece, y "semana:record" sigue mostrando el récord a quien puso ése.
    // El proveedor, qué dibuja, y el tamaño (en dp) si el sistema no lo dice.
    // El orden no se toca: "fijar" los pide por su lugar.
    static final Object[][] TABLA = {
        {SupUnoWidget.class, "sup1", 76, 84},
        {SupFilaWidget.class, "sup", 320, 84},
        {SupCuadroWidget.class, "sup", 160, 170},
        {EmpezarChicoWidget.class, "hoy", 160, 84},
        {TodayWidgetProvider.class, "hoy", 320, 84},
        {DescansoFilaWidget.class, "descanso", 320, 84},
        {DescansoCuadroWidget.class, "descanso", 160, 170},
        {WeekWidgetProvider.class, "semana", 320, 84},
        {RutinaHoyWidget.class, "hoy", 320, 170},
        {MesWidget.class, "semana", 160, 170},
        {SemanasWidget.class, "semana:volumen", 160, 170},
        {RecordWidget.class, "semana:record", 160, 84},
        {RachaWidget.class, "semana:racha", 76, 84},
        {SupSemanaWidget.class, "sup", 320, 170},
        {KettleWidget.class, "kettle", 320, 84},
    };

    private static final int[][] ZONAS = {
        {R.id.wz00, R.id.wz01, R.id.wz02, R.id.wz03, R.id.wz04},
        {R.id.wz10, R.id.wz11, R.id.wz12, R.id.wz13, R.id.wz14},
        {R.id.wz20, R.id.wz21, R.id.wz22, R.id.wz23, R.id.wz24},
        {R.id.wz30, R.id.wz31, R.id.wz32, R.id.wz33, R.id.wz34},
    };
    private static final int[] FILAS = {R.id.wzf0, R.id.wzf1, R.id.wzf2, R.id.wzf3};

    static JSONObject estado(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(TodayWidgetPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        try { return new JSONObject(prefs.getString(TodayWidgetPlugin.KEY_ESTADO, "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    /** El descanso que hay que mostrar, o null. Uno olvidado no queda para siempre. */
    static JSONObject descansoVivo(Context ctx) {
        try {
            JSONObject e = Descanso.leer(ctx);
            if (e == null) return null;
            String est = e.optString("estado", "");
            long ahora = System.currentTimeMillis(), fin = e.optLong("fin", 0);
            if ("pausa".equals(est)) return e;
            if ("corre".equals(est)) {
                // La alarma del final no llegó (el sistema la demoró): se muestra terminado.
                if (ahora > fin + 5000L) e.put("estado", "fin");
                return ahora > fin + 30L * 60L * 1000L ? null : e;
            }
            if ("fin".equals(est)) return ahora > fin + 30L * 60L * 1000L ? null : e;
        } catch (Exception ex) { /* sin descanso */ }
        return null;
    }

    private static Object[] filaDe(Class<?> clase) {
        for (Object[] f : TABLA) if (f[0] == clase) return f;
        return TABLA[4];
    }

    /** Qué hace un toque. Ver las acciones en WidgetDibujo.Plano. */
    private static PendingIntent intento(Context ctx, String accion) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        if (accion != null && accion.startsWith("sup:")) {
            Intent i = new Intent(ctx, WidgetAcciones.class).setAction(WidgetAcciones.SUP).setData(Uri.parse("modusfit://sup/" + Uri.encode(accion.substring(4))));
            return PendingIntent.getBroadcast(ctx, 9201, i, flags);
        }
        if (accion != null && accion.startsWith("descanso:")) {
            Intent i = new Intent(ctx, WidgetAcciones.class).setAction(WidgetAcciones.DESCANSO).setData(Uri.parse("modusfit://descanso/" + Uri.encode(accion.substring(9))));
            return PendingIntent.getBroadcast(ctx, 9202, i, flags);
        }
        if (accion != null && accion.startsWith("d:")) {
            String cual = accion.substring(2);
            String a = "PAUSAR".equals(cual) ? Descanso.PAUSAR : "SEGUIR".equals(cual) ? Descanso.SEGUIR : "REINICIAR".equals(cual) ? Descanso.REINICIAR : Descanso.CERRAR;
            Intent i = new Intent(ctx, RestTimerReceiver.class).setAction(a);
            return PendingIntent.getBroadcast(ctx, 9203 + Math.abs(cual.hashCode() % 50), i, flags);
        }
        return PendingIntent.getActivity(ctx, 0, abrir(ctx, accion), flags);
    }

    private static Intent abrir(Context ctx, String accion) {
        Intent abrir = new Intent(ctx, MainActivity.class);
        abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (accion != null && accion.startsWith("abrir:")) {
            // "abrir:rutina", "abrir:suplementos" o "abrir:iniciar:<fecha>:<día>".
            String resto = accion.substring(6);
            Uri.Builder u = new Uri.Builder().scheme("modusfit").authority("widget");
            if (resto.startsWith("iniciar:")) {
                String[] p = resto.substring(8).split(":", 2);
                u.appendPath("iniciar").appendQueryParameter("fecha", p[0]).appendQueryParameter("key", p.length > 1 ? p[1] : "");
            } else {
                u.appendPath(resto);
            }
            abrir.setAction(MainActivity.ACCION_WIDGET).setData(u.build());
        }
        return abrir;
    }

    /** El toque en los puntitos de Kettle, de ese widget. */
    static PendingIntent otroConsejo(Context ctx, int id) {
        Intent i = new Intent(ctx, WidgetAcciones.class).setAction(WidgetAcciones.CONSEJO).setData(Uri.parse("modusfit://consejo/" + id));
        return PendingIntent.getBroadcast(ctx, 9204, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void pasarConsejo(Context ctx, int id) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        WidgetAjustes.otroConsejo(ctx, id);
        pintar(ctx, mgr, id, filaDe(mgr, id), true);
    }

    /** El tamaño del widget en dp, o el de la tabla si el sistema no lo dice. */
    static int[] tamano(Context ctx, AppWidgetManager mgr, int id, Object[] fila) {
        Bundle o = mgr.getAppWidgetOptions(id);
        boolean vertical = ctx.getResources().getConfiguration().orientation != Configuration.ORIENTATION_LANDSCAPE;
        int w = o == null ? 0 : o.getInt(vertical ? AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0);
        int h = o == null ? 0 : o.getInt(vertical ? AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        return new int[]{w > 0 ? w : (Integer) fila[2], h > 0 ? h : (Integer) fila[3]};
    }

    /**
     * Cuál suplemento le toca a un bloque de uno por uno: el primero que
     * pusiste, el primero de la lista; el segundo, el segundo… Fijo por lugar
     * y no "el que falta": si cambiara al tocarlo, un doble toque anotaría otro.
     */
    private static int lugar(Context ctx, AppWidgetManager mgr, int id) {
        int n = 0;
        for (Object[] f : TABLA) {
            if (!((String) f[1]).startsWith("sup")) continue;
            for (int x : mgr.getAppWidgetIds(new ComponentName(ctx, (Class<?>) f[0]))) {
                if (x < id && ("sup1".equals(f[1]) || tamano(ctx, mgr, x, f)[0] < 115)) n++;
            }
        }
        return n;
    }

    /** La fila de la tabla de un widget ya puesto, por su número. */
    static Object[] filaDe(AppWidgetManager mgr, int id) {
        android.appwidget.AppWidgetProviderInfo info = mgr.getAppWidgetInfo(id);
        if (info != null) for (Object[] f : TABLA) if (((Class<?>) f[0]).getName().equals(info.provider.getClassName())) return f;
        return TABLA[4];
    }

    static void pintar(Context ctx, AppWidgetManager mgr, int id, Object[] fila) { pintar(ctx, mgr, id, fila, false); }

    private static void pintar(Context ctx, AppWidgetManager mgr, int id, Object[] fila, boolean pasa) {
        float d = ctx.getResources().getDisplayMetrics().density;
        String tipo = (String) fila[1];
        int[] dp = tamano(ctx, mgr, id, fila);
        int wdp = dp[0], hdp = dp[1];
        // Un tope, para no pasarle al sistema una imagen enorme.
        int w = Math.min(Math.round(wdp * d), 1400), h = Math.min(Math.round(hdp * d), 1000);

        String hoy = WidgetAcciones.hoy();
        JSONObject est = estado(ctx);
        // Los últimos siete días de los suplementos salen de las tomas del teléfono.
        if (tipo.startsWith("sup")) { try { est.put("_tomas", WidgetAcciones.tomas(ctx)); } catch (Exception e) { /* sin historia */ } }
        WidgetDibujo.Plano p = WidgetDibujo.plano(ctx, tipo, w, h, est, hoy, WidgetAcciones.tomasDe(ctx, hoy), "descanso".equals(tipo) ? descansoVivo(ctx) : null,
            tipo.startsWith("sup") ? lugar(ctx, mgr, id) : "kettle".equals(tipo) ? WidgetAjustes.consejo(ctx, id) : 0, false, WidgetAjustes.trasluz(ctx, id), Build.VERSION.SDK_INT >= 31);
        if (Build.VERSION.SDK_INT >= 31 && p.mazo != null) {
            // Con datos nuevos se vuelve al primero, que es el que más importa.
            if (!pasa) WidgetAjustes.primerConsejo(ctx, id);
            // La plantilla de una colección tiene que poder completarse (FLAG_MUTABLE); el destino va fijo.
            PendingIntent plantilla = PendingIntent.getActivity(ctx, 9205, abrir(ctx, p.raiz), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            mgr.updateAppWidget(id, KettleMazo.armar(ctx, id, p, intento(ctx, p.raiz), plantilla, WidgetAjustes.trasluz(ctx, id), WidgetAjustes.consejo(ctx, id)));
            return;
        }

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_zonas);
        v.setImageViewBitmap(R.id.modus_widget_imagen, p.bmp);
        v.setOnClickPendingIntent(R.id.today_widget_root, intento(ctx, p.raiz));
        v.setContentDescription(R.id.today_widget_root, p.dice);
        v.setViewPadding(R.id.wz, p.pl, p.pt, p.pr, p.pb);
        for (int f = 0; f < 4; f++) {
            v.setViewVisibility(FILAS[f], f < p.filas ? View.VISIBLE : View.GONE);
            for (int k = 0; k < 5; k++) {
                boolean hay = f < p.filas && k < p.cols[f];
                v.setViewVisibility(ZONAS[f][k], hay ? View.VISIBLE : View.GONE);
                if (hay) {
                    String a = p.acciones[f * 5 + k];
                    v.setOnClickPendingIntent(ZONAS[f][k], "consejo".equals(a) ? otroConsejo(ctx, id) : intento(ctx, a == null ? p.raiz : a));
                    v.setContentDescription(ZONAS[f][k], p.rotulos[f * 5 + k]);
                }
            }
        }
        if (p.crono) {
            v.setViewVisibility(R.id.wcrono, View.VISIBLE);
            v.setViewPadding(R.id.wcrono, p.cl, p.ct, Math.max(0, w - p.cr), Math.max(0, h - p.cb));
            v.setTextViewTextSize(R.id.wcrono, TypedValue.COMPLEX_UNIT_PX, p.cronoTam);
            v.setTextColor(R.id.wcrono, p.cronoColor);
            v.setChronometerCountDown(R.id.wcrono, p.cronoBaja);
            v.setChronometer(R.id.wcrono, p.cronoBase, p.cronoFormato, true);
        } else {
            v.setViewVisibility(R.id.wcrono, View.GONE);
            v.setChronometer(R.id.wcrono, 0, null, false);
        }
        mgr.updateAppWidget(id, v);
    }

    /** Vuelve a pintar todos los widgets de Modus Fit que haya en la pantalla (o sólo los de un tipo). */
    static void pintarTodos(Context ctx) { pintarLos(ctx, null); }

    static void pintarLos(Context ctx, String tipo) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            for (Object[] fila : TABLA) {
                if (tipo != null && !((String) fila[1]).startsWith(tipo)) continue;
                for (int id : mgr.getAppWidgetIds(new ComponentName(ctx, (Class<?>) fila[0]))) {
                    try { pintar(ctx, mgr, id, fila); } catch (Exception e) { /* un widget roto no frena a los demás */ }
                }
            }
        } catch (Exception e) { /* sin widgets */ }
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        Object[] fila = filaDe(getClass());
        for (int id : ids) {
            try { pintar(ctx, mgr, id, fila); } catch (Exception e) { /* ignorado a propósito */ }
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle opciones) {
        Object[] fila = filaDe(getClass());
        try { pintar(ctx, mgr, id, fila); } catch (Exception e) { /* ignorado a propósito */ }
        // Al achicarlo o agrandarlo puede cambiar qué suplemento le toca a los demás.
        if (((String) fila[1]).startsWith("sup")) pintarLos(ctx, "sup");
    }

    // Al sacar un bloque de suplemento, los que quedan se reacomodan.
    @Override
    public void onDeleted(Context ctx, int[] ids) {
        for (int id : ids) WidgetAjustes.olvidar(ctx, id);
        if (((String) filaDe(getClass())[1]).startsWith("sup")) pintarLos(ctx, "sup");
    }
}

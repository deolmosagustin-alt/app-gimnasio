package com.agustin.fitness;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Bundle;
import android.view.View;

import androidx.test.core.app.ApplicationProvider;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAppWidgetManager;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Scanner;

/**
 * Los widgets sin emulador: Robolectric los dibuja con el mismo código (y la
 * misma letra) que el teléfono. Con WIDGETS_FOTOS=<carpeta> deja los PNG.
 */
@RunWith(RobolectricTestRunner.class)
@Config(qualifiers = "w411dp-h891dp-xxhdpi")
public class WidgetFotosTest {
    private static final String HOY = "2026-12-17";
    private static final String[] TIPOS = {"hoy", "descanso", "sup", "semana", "kettle"};
    private static final String[] ESTILOS = {"discos", "esfera"};
    private static final int[][] TAM = {{76, 84}, {164, 84}, {252, 84}, {344, 84}, {252, 176}, {164, 176}, {344, 176}};
    private Context ctx;
    private String carpeta;

    @Before public void antes() { ctx = ApplicationProvider.getApplicationContext(); carpeta = System.getenv("WIDGETS_FOTOS"); }

    static JSONObject base() throws Exception {
        try (InputStream in = WidgetFotosTest.class.getResourceAsStream("/estado.json"); Scanner s = new Scanner(in, "UTF-8").useDelimiter("\\A")) { return new JSONObject(s.next()); }
    }

    /** Los estados: cada uno es el de muestra con un cambio. */
    static JSONObject estado(String cual) throws Exception {
        JSONObject e = base();
        JSONArray a = e.getJSONArray("agenda");
        switch (cual) {
            case "vacio": return new JSONObject();
            case "viejo": e.put("fecha", "2026-12-05"); e.put("agenda", new JSONArray()); e.getJSONObject("tira").put("lunes", "2026-11-30"); e.getJSONObject("semanas").put("lunes", "2026-11-30"); return e;
            case "descansa": a.put(0, new JSONObject("{\"f\":\"" + HOY + "\",\"dia\":\"jueves\"}")); e.remove("kettle"); return e;
            case "sesion": e.put("ahora", new JSONObject("{\"hechas\":6,\"sesion\":true,\"sigue\":{\"ej\":\"Remo con barra\",\"n\":4,\"de\":4,\"meta\":\"9 × 72,5 kg\"}}")); return e;
            case "desorden": e.put("ahora", new JSONObject("{\"hechas\":7,\"sesion\":true,\"por\":[0,4,1,2,0],\"sigue\":{\"ej\":\"Jalón al pecho\",\"n\":2,\"de\":3,\"meta\":\"9 × 60 kg\"}}")); return e;
            case "ultimo": e.put("ahora", new JSONObject("{\"hechas\":15,\"sesion\":true,\"por\":[3,4,3,3,2],\"sigue\":{\"ej\":\"Curl martillo\",\"n\":3,\"de\":3,\"meta\":\"12 × 16 kg\"}}")); return e;
            case "sesionvieja": e.put("ahora", new JSONObject("{\"hechas\":6,\"sesion\":true}")); return e;
            case "listo":
                e.put("ahora", new JSONObject("{\"hechas\":16,\"listo\":true}")); e.remove("kettle");
                e.getJSONObject("tira").put("planeados", 3).getJSONArray("dias").getJSONObject(3).put("s", 16);
                e.getJSONObject("sup").getJSONObject("tomas").put(HOY, new JSONObject("{\"cre\":[1,1],\"ome\":[1,1],\"mag\":[2,1],\"pro\":[1,1],\"vit\":[1,1]}"));
                return e;
            case "largo":
                a.getJSONObject(0).put("titulo", "Espalda, hombros y bíceps").put("lista", new JSONArray("[{\"n\":\"Elevaciones laterales con mancuernas sentado\",\"s\":5,\"p\":\"112,75 lb\"},{\"n\":\"Remo\",\"s\":1,\"p\":\"\"},{\"n\":\"Curl\",\"s\":3,\"p\":\"12 reps\"},{\"n\":\"Curl 2\",\"s\":3},{\"n\":\"Curl 3\",\"s\":3},{\"n\":\"Curl 4\",\"s\":3},{\"n\":\"Curl 5\",\"s\":3},{\"n\":\"Curl 6\",\"s\":3}]"));
                e.put("kettle", new JSONObject().put("texto", "Hace tres semanas que no superás tu press banca con mancuernas inclinado: probá con una descarga corta y volvé con el mismo peso."));
                e.getJSONObject("tira").put("racha", 104).put("planeados", 6);
                e.getJSONObject("semanas").put("v", new JSONArray("[1,2,3,4,5,6,7,128450]")).put("u", "lb");
                e.getJSONObject("record").put("ej", "Elevaciones laterales con mancuernas").put("serie", "12 × 112,75 lb");
                e.getJSONObject("descanso").put("tuyos", new JSONArray("[600,45]"));
                e.getJSONObject("sup").put("lista", new JSONArray("[{\"id\":\"a\",\"nombre\":\"Multivitamínico completo\",\"dosis\":6},{\"id\":\"b\",\"nombre\":\"B\"},{\"id\":\"c\",\"nombre\":\"Cafeína\"},{\"id\":\"d\",\"nombre\":\"D\"},{\"id\":\"e\",\"nombre\":\"E\"},{\"id\":\"f\",\"nombre\":\"F\"},{\"id\":\"g\",\"nombre\":\"G\"}]"));
                return e;
            default: return e;
        }
    }

    static JSONObject vivo(String est) throws Exception {
        long ahora = System.currentTimeMillis();
        return new JSONObject().put("estado", est).put("duracion", 120).put("restante", 52).put("titulo", "Remo, serie 4 de 4").put("fin", ahora + ("fin".equals(est) ? -12000 : 84000));
    }

    private void guardar(String nombre, Bitmap b) throws Exception {
        if (carpeta == null) return;
        new File(carpeta).mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(carpeta, nombre + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }

    private WidgetDibujo.Plano dibujar(String nombre, String tipo, int w, int h, JSONObject e, JSONObject vivo, String estilo, boolean trasluz) throws Exception {
        JSONObject sup = e.optJSONObject("sup"), todas = sup == null ? null : sup.optJSONObject("tomas");
        WidgetDibujo.Plano p = WidgetDibujo.plano(ctx, tipo, w * 3, h * 3, e, HOY, todas == null ? null : todas.optJSONObject(HOY), vivo, 0, true, estilo, trasluz);
        assertTrue(nombre, p.filas <= 4);
        for (int f = 0; f < p.filas; f++) for (int k = 0; k < p.cols[f]; k++) {
            assertNotNull(nombre + " zona " + f + "," + k, p.acciones[f * 5 + k]);
            assertNotNull(nombre + " rótulo " + f + "," + k, p.rotulos[f * 5 + k]);
        }
        if (p.filas > 0) {
            // Lo que se toca mide unos 48 dp de ancho y 40 de alto como mínimo.
            float alto = (h * 3 - p.pt - p.pb) / 3f / p.filas;
            assertTrue(nombre + " zona de " + alto + " dp de alto", alto >= 39);
            for (int f = 0; f < p.filas; f++) { float an = (w * 3 - p.pl - p.pr) / 3f / p.cols[f]; assertTrue(tipo + " " + nombre + " zona de " + an + " dp de ancho en " + w, an >= 46); }
        }
        guardar(estilo + "-" + tipo.split(":")[0] + "-" + nombre + "-" + w + "x" + h, p.bmp);
        return p;
    }

    @Test public void todos() throws Exception {
        for (String s : ESTILOS) for (int[] t : TAM) {
            for (String tipo : TIPOS) for (String e : new String[]{"normal", "vacio", "viejo", "descansa", "sesion", "desorden", "ultimo", "sesionvieja", "listo", "largo"}) dibujar(e, tipo, t[0], t[1], estado(e), null, s, false);
            for (String v : new String[]{"corre", "pausa", "fin"}) dibujar(v, "descanso", t[0], t[1], base(), vivo(v), s, false);
            for (String f : new String[]{"record", "racha", "volumen"}) dibujar(f, "semana:" + f, t[0], t[1], estado("normal"), null, s, false);
            for (String tipo : TIPOS) dibujar("trasluz", tipo, t[0], t[1], base(), null, s, true);
        }
    }

    /** El widget entero como lo arma el sistema: la imagen, las zonas y el reloj en vivo. */
    @Test public void deVerdad() throws Exception {
        JSONObject e = base();
        String hoy = WidgetAcciones.hoy();
        e.put("fecha", hoy);
        ctx.getSharedPreferences(TodayWidgetPlugin.PREFS_NAME, 0).edit().putString(TodayWidgetPlugin.KEY_ESTADO, e.toString()).commit();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        ShadowAppWidgetManager sh = Shadows.shadowOf(mgr);
        for (Object[] fila : ModusWidget.TABLA) {
            @SuppressWarnings("unchecked") Class<? extends ModusWidget> clase = (Class<? extends ModusWidget>) fila[0];
            int id = sh.createWidget(clase, R.layout.widget_zonas);
            View v = sh.getViewFor(id);
            assertEquals(clase.getSimpleName(), View.VISIBLE, v.findViewById(R.id.modus_widget_imagen).getVisibility());
            assertNotNull(clase.getSimpleName(), v.getContentDescription());
        }
        Descanso.iniciarRapido(ctx, 90);
        for (String s : ESTILOS) for (int[] t : TAM) {
            int id = sh.createWidget(DescansoFilaWidget.class, R.layout.widget_zonas);
            Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, t[0]);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, t[1]);
            mgr.updateAppWidgetOptions(id, o);
            WidgetAjustes.guardar(ctx, id, s, false);
            ModusWidget.pintar(ctx, mgr, id, ModusWidget.TABLA[5]);
            View v = sh.getViewFor(id);
            assertEquals("el reloj en vivo", View.VISIBLE, v.findViewById(R.id.wcrono).getVisibility());
            v.measure(View.MeasureSpec.makeMeasureSpec(t[0] * 3, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(t[1] * 3, View.MeasureSpec.EXACTLY));
            v.layout(0, 0, t[0] * 3, t[1] * 3);
            Bitmap b = Bitmap.createBitmap(t[0] * 3, t[1] * 3, Bitmap.Config.ARGB_8888);
            v.draw(new Canvas(b));
            guardar(s + "-descanso-envivo-" + t[0] + "x" + t[1], b);
        }
    }

    @Test public void ajustes() throws Exception {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int id = Shadows.shadowOf(mgr).createWidget(TodayWidgetProvider.class, R.layout.widget_zonas);
        android.content.Intent i = new android.content.Intent(ctx, WidgetAjustesActivity.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        ctx.getSharedPreferences(TodayWidgetPlugin.PREFS_NAME, 0).edit().putString(TodayWidgetPlugin.KEY_ESTADO, base().toString()).commit();
        WidgetAjustesActivity a = Robolectric.buildActivity(WidgetAjustesActivity.class, i).setup().get();
        View v = a.getWindow().getDecorView();
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        guardar("ajustes", b);
        assertEquals(WidgetDibujo.ESTILO, WidgetAjustes.estilo(ctx, id));
    }
}

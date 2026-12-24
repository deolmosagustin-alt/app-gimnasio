package com.agustin.fitness;

import static com.agustin.fitness.WidgetDibujo.ANGOSTA;
import static com.agustin.fitness.WidgetDibujo.CANTO;
import static com.agustin.fitness.WidgetDibujo.CLARO;
import static com.agustin.fitness.WidgetDibujo.NEGRO;
import static com.agustin.fitness.WidgetDibujo.NEGRO3;
import static com.agustin.fitness.WidgetDibujo.SUAVE;
import static com.agustin.fitness.WidgetDibujo.TEXTO;
import static com.agustin.fitness.WidgetDibujo.VERDE;
import static com.agustin.fitness.WidgetDibujo.icono;
import static com.agustin.fitness.WidgetDibujo.pincel;
import static com.agustin.fitness.WidgetDibujo.texto;
import static com.agustin.fitness.WidgetDibujo.trazo;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * EL DIBUJO DE LAS NOTIFICACIONES (23/12/2026; pedido: "mejoremos el diseño de
 * la notificación del cronómetro… y de todas las notif en general, que se
 * asemejen a las de Spotify, con mucho diseño"). Una sola familia: la placa
 * entera del color del dato, como la tapa del disco en Spotify; un disco de
 * goma enorme que se sale por la derecha; la tinta y los botones, en el negro
 * del ícono. Cada aviso cambia lo que hace el disco.
 *
 * Acá se dibuja la imagen; Aviso la mete en la notificación con sus zonas que
 * se tocan y el reloj en vivo. Todo en dp, como los widgets.
 */
final class AvisoDibujo {
    private AvisoDibujo() {}

    static final int AZUL = 0xFF6C93E6, VIOLETA = 0xFF9A7BE8, ORO = WidgetDibujo.ORO;
    /** Alto cerrada (lo que deja Android 12+) y abierta. */
    static final int CHICA = 48, RELOJ = 176, CARTEL = 164, ALTO_BOTONES = 44, MARGEN = 12;
    /** Cuánto ocupa cada botón: el mismo reparto que los pesos de aviso_grande.xml. */
    static final float[] PESOS = {2.1f, 1.35f, 1f};

    /** El color de la placa: el del dato, aclarado hasta que la tinta negra se lea de sobra. */
    static int fondo(int color) {
        int f = color | 0xFF000000;
        for (float t = 0; t < 0.9f && contraste(f, NEGRO) < 7f; t += 0.03f) f = Descanso.mezclar(color, Color.WHITE, t);
        return f;
    }

    private static double luz(int c) {
        double[] v = {Color.red(c) / 255.0, Color.green(c) / 255.0, Color.blue(c) / 255.0};
        for (int i = 0; i < 3; i++) v[i] = v[i] <= 0.03928 ? v[i] / 12.92 : Math.pow((v[i] + 0.055) / 1.055, 2.4);
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    }

    static double contraste(int a, int b) {
        double x = luz(a), y = luz(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }

    static WidgetDibujo.Lienzo lienzo(Context ctx, float w, float h) {
        WidgetDibujo.fuentes(ctx);
        WidgetDibujo.Lienzo l = new WidgetDibujo.Lienzo();
        l.w = w; l.h = h;
        // Android descarta las vistas propias muy pesadas: la imagen no pasa de 1,9 MB.
        l.d = Math.min(ctx.getResources().getDisplayMetrics().density, (float) Math.sqrt(475000f / (w * h)));
        l.p = new WidgetDibujo.Plano();
        l.p.bmp = Bitmap.createBitmap(Math.round(w * l.d), Math.round(h * l.d), Bitmap.Config.ARGB_8888);
        l.c = new Canvas(l.p.bmp);
        l.c.scale(l.d, l.d);
        return l;
    }

    /** La placa, y todo lo que sigue queda recortado a su forma. */
    private static void placa(WidgetDibujo.Lienzo l, int color) {
        float r = l.h <= CHICA ? 14 : 20;
        Path q = new Path();
        q.addRoundRect(new RectF(0, 0, l.w, l.h), r, r, Path.Direction.CW);
        l.c.drawPath(q, pincel(color));
        l.c.clipPath(q);
        if (color == NEGRO) l.c.drawRoundRect(new RectF(0.75f, 0.75f, l.w - 0.75f, l.h - 0.75f), r, r, trazo(CANTO, 1.5f));
    }

    /**
     * Un disco de goma como los de la barra: el canto, el labio, el nombre en
     * relieve y el centro de metal. En la goma negra (en pausa), el labio lleva
     * el color.
     */
    static void disco(Canvas c, float cx, float cy, float r, int goma, int labio, boolean letras) {
        c.drawCircle(cx, cy, r, pincel(goma));
        Paint p = trazo(labio, Math.max(1, r * 0.035f));
        c.drawCircle(cx, cy, r * 0.93f, p);
        c.drawCircle(cx, cy, r * 0.52f, p);
        c.drawCircle(cx, cy, r * 0.40f, pincel(NEGRO));
        c.drawCircle(cx, cy, r * 0.33f, trazo(Descanso.mezclar(NEGRO, Color.WHITE, 0.22f), Math.max(0.8f, r * 0.02f)));
        if (!letras) return;
        Paint t = pincel(labio);
        t.setTypeface(ANGOSTA);
        t.setTextSize(r * 0.24f);
        t.setTextAlign(Paint.Align.CENTER);
        t.setLetterSpacing(0.06f);
        Path arco = new Path();
        float a = r * 0.64f;
        for (int k = 0; k < 3; k++) {
            arco.reset();
            arco.addArc(new RectF(cx - a, cy - a, cx + a, cy + a), 120 + k * 120, 100);
            c.drawTextOnPath("Modus Fit", arco, 0, 0, t);
        }
    }

    private static int goma(int fondo) { return Descanso.mezclar(fondo, NEGRO, 0.17f); }
    private static int labio(int fondo) { return Descanso.mezclar(fondo, NEGRO, 0.36f); }

    /** Un botón: lleno manda; los otros son del mismo color, más hondos. */
    private static void boton(WidgetDibujo.Lienzo l, RectF q, String ico, String rotulo, int color, int tinta) {
        l.c.drawRoundRect(q, q.height() / 2f, q.height() / 2f, pincel(color));
        float tam = 15, an = rotulo == null ? 0 : WidgetDibujo.ancho(rotulo, tam, ANGOSTA), ic = ico == null ? 0 : 20;
        float libre = q.width() - 20 - (ic > 0 ? ic + 6 : 0);
        an = Math.max(0, Math.min(an, libre));
        float x = q.centerX() - (an + ic + (an > 0 && ic > 0 ? 6 : 0)) / 2f;
        if (ico != null) { icono(l.c, ico, x + ic / 2f, q.centerY(), ic, tinta); x += ic + 6; }
        if (rotulo != null) texto(l, rotulo, x, q.centerY() + 5.4f, tam, tinta, ANGOSTA, -1, libre);
    }

    /** Las cajas de los botones, con el mismo reparto que las zonas que se tocan. */
    static RectF[] cajas(float w, float h, int n) {
        RectF[] r = new RectF[3];
        float ancho = w - MARGEN * 2 + 8, x = MARGEN - 4, suma = PESOS[0] + (n > 2 ? PESOS[1] : 0) + (n > 1 ? PESOS[2] : 0);
        for (int i = 0; i < 3; i++) {
            if ((i == 1 && n < 3) || (i == 2 && n < 2)) continue;
            float an = ancho * PESOS[i] / suma;
            r[i] = new RectF(x + 4, h - MARGEN - ALTO_BOTONES, x + an - 4, h - MARGEN);
            x += an;
        }
        return r;
    }

    // ══ EL DESCANSO ═════════════════════════════════════════════════════
    /** e: el estado guardado por Descanso. */
    static WidgetDibujo.Plano descanso(Context ctx, JSONObject e, boolean grande, float w) {
        WidgetDibujo.Lienzo l = lienzo(ctx, w, grande ? RELOJ : CHICA);
        String estado = e.optString("estado", "corre");
        boolean pausa = "pausa".equals(estado), fin = "fin".equals(estado);
        int color = fondo(fin ? VERDE : e.optInt("color", Descanso.ACENTO));
        int placa = pausa ? NEGRO : color, tinta = pausa ? CLARO : NEGRO, suave = pausa ? SUAVE : Descanso.mezclar(color, NEGRO, 0.78f);
        int goma = pausa ? 0xFF15161D : goma(color), labio = pausa ? Descanso.mezclar(color, NEGRO, 0.45f) : labio(color);
        // En un teléfono angosto todo se achica parejo.
        float k = Math.max(0.68f, Math.min(1, l.w / (grande ? 300f : 262f)));
        placa(l, placa);
        long ahora = System.currentTimeMillis();
        String que = e.optString("titulo", "Descanso");
        // La primera línea del detalle es la meta o el récord de lo que sigue.
        String cuerpo = e.optString("cuerpo", ""), detalle = e.optString("detalle", "");
        String[] partes = (cuerpo.isEmpty() ? detalle : cuerpo + "\n" + detalle).split("\n");
        String meta = partes.length > 0 ? partes[0] : "", serie = "";
        for (String s : partes) if (s.startsWith("Serie ")) serie = s;
        if (meta.equals(serie) || meta.startsWith("Descanso de")) meta = "";

        if (!grande) {
            float r = 40, cx = w - 26, cy = 24;
            if (k < 1) l.c.drawCircle(cx, cy, 16, pincel(NEGRO));
            else disco(l.c, cx, cy, r, goma, labio, false);
            if (k < 1) r = 16;
            icono(l.c, fin ? "reinicio" : pausa ? "play" : "pausa", cx, cy, 17, color);
            reloj(l, e, estado, 12, 24, 29 * Math.max(0.8f, k), pausa ? color : tinta, ahora);
            float cifras = pausa ? WidgetDibujo.ancho(Descanso.reloj(e.optInt("restante", 0)), 29 * Math.max(0.8f, k), ANGOSTA) + 9 : (fin ? 92 : 80) * Math.max(0.8f, k);
            float x = 12 + cifras, libre = cx - r - 4 - x;
            String abajo = pausa ? "En pausa" : !meta.isEmpty() ? meta : fin ? "Te toca" : serie;
            if (WidgetDibujo.ancho(que, 11, ANGOSTA) > libre) WidgetDibujo.parrafo(l, que, x, 7, libre, 34, 14, 10.5f, tinta, ANGOSTA, -1, 0);
            else if (abajo.isEmpty()) texto(l, que, x, 29, 14.5f, tinta, ANGOSTA, -1, libre);
            else { texto(l, que, x, 21, 14.5f, tinta, ANGOSTA, -1, libre); texto(l, abajo, x, 37, 12, suave, TEXTO, -1, libre); }
            l.p.cols[0] = 1;
            l.p.acciones[0] = fin ? Descanso.REINICIAR : pausa ? Descanso.SEGUIR : Descanso.PAUSAR;
            l.p.rotulos[0] = fin ? "Reiniciar" : pausa ? "Seguir" : "Pausar";
            return l.p;
        }
        float r = 82 * k, cx = w - 42 * k, cy = 45;
        // "Serie 3 de 4" va en el centro del disco: 3/4.
        String cuenta = serie.matches("Serie \\d+ de \\d+") ? serie.substring(6).replace(" de ", "/") : null;
        disco(l.c, cx, cy, r, goma, labio, true);
        if (fin) icono(l.c, "tilde", cx, cy, 34, color);
        else if (pausa) icono(l.c, "pausa", cx, cy, 30, color);
        else if (cuenta != null) texto(l, cuenta, cx, cy + 9 * k, 25 * k, color, ANGOSTA, 0, 46 * k);
        reloj(l, e, estado, 16, 42, (pausa ? (e.optInt("restante", 0) >= 600 ? 54 : 62) : fin ? 46 : 58) * k, pausa ? color : tinta, ahora);
        float libre = w - 32;
        texto(l, fin ? "Te toca " + que : que, 16, 90, 18, tinta, ANGOSTA, -1, libre);
        String abajo = pausa ? "En pausa" + (meta.isEmpty() ? "" : ". " + meta) : meta.isEmpty() ? serie : serie.isEmpty() ? meta : fin || cuenta == null ? meta + ", " + serie.toLowerCase() : meta;
        texto(l, abajo, 16, 107, 13, suave, TEXTO, -1, libre);

        int n = fin ? 2 : 3;
        RectF[] b = cajas(w, l.h, n);
        int hondo = pausa ? NEGRO3 : Descanso.mezclar(color, NEGRO, 0.22f);
        boton(l, b[0], fin ? "reinicio" : pausa ? "play" : "pausa", fin ? "Reiniciar" : pausa ? "Seguir" : "Pausar", pausa ? color : NEGRO, pausa ? NEGRO : CLARO);
        if (n == 3) boton(l, b[1], null, "+15 s", hondo, tinta);
        boton(l, b[2], "cruz", null, hondo, tinta);
        l.p.acciones[0] = fin ? Descanso.REINICIAR : pausa ? Descanso.SEGUIR : Descanso.PAUSAR;
        l.p.rotulos[0] = fin ? "Reiniciar" : pausa ? "Seguir" : "Pausar";
        l.p.acciones[1] = Descanso.MAS15; l.p.rotulos[1] = "Sumar 15 segundos";
        l.p.acciones[2] = Descanso.CERRAR; l.p.rotulos[2] = "Cerrar";
        l.p.cols[0] = n;
        return l.p;
    }

    private static void reloj(WidgetDibujo.Lienzo l, JSONObject e, String estado, float x, float cy, float tam, int color, long ahora) {
        if ("pausa".equals(estado)) {
            texto(l, Descanso.reloj(e.optInt("restante", 0)), x, cy + tam * 0.36f, tam, color, ANGOSTA, -1, l.w);
            return;
        }
        // En vivo: el sistema lo mueve solo, sin despertar la app. No acepta la letra de la app.
        boolean fin = "fin".equals(estado);
        l.p.crono = true;
        l.p.cronoBase = e.optLong("fin", ahora) - ahora;
        l.p.cronoBaja = !fin;
        l.p.cronoFormato = fin ? "+%s" : null;
        l.p.cronoTam = tam;
        l.p.cronoColor = color;
        l.p.cl = Math.round(x);
        // La caja del sistema mide 1,17 veces la letra y la cifra queda en su centro.
        l.p.ct = Math.max(0, Math.round(cy - tam * 0.585f));
    }

    // ══ LOS CARTELES ════════════════════════════════════════════════════
    /**
     * d: tipo (recordatorio, semana, mes, record, llego, reto, paso), color,
     * arriba (qué es), grande (el dato), abajo (el detalle), boton, y lo que
     * dibuja el disco: n (discos), dias (semana: el color de cada día o 0),
     * mes (la lista de días que fue) y primero, quien, y para "paso" sus
     * niveles, el del otro y el tuyo.
     */
    static WidgetDibujo.Plano cartel(Context ctx, JSONObject d, boolean grande, float w) {
        WidgetDibujo.Lienzo l = lienzo(ctx, w, grande ? CARTEL : CHICA);
        String tipo = d.optString("tipo");
        int color = fondo(d.optInt("color", VERDE)), suave = Descanso.mezclar(color, NEGRO, 0.78f);
        placa(l, color);
        String arriba = d.optString("arriba"), dato = d.optString("grande"), abajo = d.optString("abajo");
        if (!grande) {
            float r = 40, cx = w - 26;
            disco(l.c, cx, 24, r, goma(color), labio(color), false);
            centro(l, tipo, d, cx, 24, 17, color);
            float libre = cx - r - 4 - 14;
            texto(l, d.optString("titulo", arriba), 14, 21, 16, NEGRO, ANGOSTA, -1, libre);
            texto(l, d.optString("corto", abajo), 14, 37, 12, suave, TEXTO, -1, libre);
            if ("recordatorio".equals(tipo)) { // el ▶ del disco inicia, como el botón
                l.p.cols[0] = 1;
                l.p.acciones[0] = d.optString("accion", "abrir");
                l.p.rotulos[0] = d.optString("boton");
            }
            return l.p;
        }
        float libre = w - 32;
        if ("recordatorio".equals(tipo)) barra(l, Math.max(1, Math.min(8, d.optInt("n", 4))), color);
        else if ("semana".equals(tipo)) semana(l, d, color);
        else if ("mes".equals(tipo)) { mes(l, d, color); libre = w - pasoMes(w) * 7 - 40; }
        else if ("paso".equals(tipo)) { duelo(l, d, color); libre = w - 150; }
        else {
            float k = Math.max(0.6f, Math.min(1, w / 300f));
            if (w < 260) k = 0.6f;
            disco(l.c, w - 42 * k, 50 * k, 82 * k, goma(color), labio(color), true);
            centro(l, tipo, d, w - 42 * k, 50 * k, 32 * k, color);
            libre = w - 20 - 124 * k;
        }
        texto(l, arriba, 16, 27, 13, suave, TEXTO, -1, libre);
        float paraDato = "recordatorio".equals(tipo) ? w * 0.68f - 16 : libre;
        if (WidgetDibujo.ancho(dato, 28, ANGOSTA) > paraDato) {
            // Un nombre largo va en dos renglones, y el detalle queda en la cerrada.
            if (WidgetDibujo.parrafo(l, dato, 16, 36, paraDato, 64, 30, 13, NEGRO, ANGOSTA, -1, -1) > 34) abajo = "";
        } else texto(l, dato, 16, 64, 40, NEGRO, ANGOSTA, -1, paraDato);
        if (!"semana".equals(tipo)) WidgetDibujo.parrafo(l, abajo, 16, 73, "recordatorio".equals(tipo) ? w * 0.52f : libre, 32, 13, 11, suave, TEXTO, -1, -1);
        RectF[] b = cajas(w, l.h, 1);
        b[0].right = Math.min(b[0].right, b[0].left + WidgetDibujo.ancho(d.optString("boton"), 15, ANGOSTA) + 62);
        boton(l, b[0], "recordatorio".equals(tipo) ? "play" : null, d.optString("boton"), NEGRO, CLARO);
        l.p.cols[0] = 1;
        l.p.acciones[0] = d.optString("accion", "abrir");
        l.p.rotulos[0] = d.optString("boton");
        return l.p;
    }

    /** Lo que va en el centro de metal del disco. */
    private static void centro(WidgetDibujo.Lienzo l, String tipo, JSONObject d, float cx, float cy, float tam, int color) {
        String quien = d.optString("quien");
        if ("record".equals(tipo)) icono(l.c, "copa", cx, cy, tam, color);
        else if ("recordatorio".equals(tipo)) icono(l.c, "play", cx, cy, tam, color);
        else if (!quien.isEmpty()) texto(l, quien.substring(0, 1).toUpperCase(), cx, cy + tam * 0.36f, tam, color, ANGOSTA, 0, tam * 2);
        else texto(l, String.valueOf(d.optInt("n", 0)), cx, cy + tam * 0.36f, tam, color, ANGOSTA, 0, tam * 1.6f);
    }

    /** La punta de una barra cargada, de costado: un disco por ejercicio. */
    private static void barra(WidgetDibujo.Lienzo l, int n, int color) {
        float cy = 82, x = l.w;
        float punta = l.w * 0.62f, an = Math.min(17, (l.w * 0.3f) / n);
        l.c.drawRect(punta, cy - 4, l.w, cy + 4, pincel(NEGRO));
        l.c.drawRoundRect(new RectF(punta - 3, cy - 6.5f, punta + 5, cy + 6.5f), 2, 2, pincel(NEGRO));
        for (int i = 0; i < n; i++) {
            // Los grandes van contra el tope, como se cargan.
            float alto = 134 - i * Math.min(13, 78f / n), der = x - i * an;
            RectF q = new RectF(der - an + 2, cy - alto / 2, der, cy + alto / 2);
            l.c.drawRoundRect(q, 4, 4, pincel(i % 2 == 0 ? goma(color) : labio(color)));
            l.c.drawRoundRect(new RectF(q.left + 2.5f, q.top + 6, q.left + 4.2f, q.bottom - 6), 1, 1, pincel(Descanso.mezclar(color, Color.WHITE, 0.25f)));
        }
    }

    /** Los siete días: un disco por día que fuiste; los otros, su lugar vacío. */
    private static void semana(WidgetDibujo.Lienzo l, JSONObject d, int color) {
        JSONArray dias = d.optJSONArray("dias");
        String iniciales = "LMXJVSD";
        float paso = (l.w - 24) / 7f, r = Math.min(13.5f, paso / 2f - 2);
        for (int i = 0; i < 7; i++) {
            float cx = 12 + paso * (i + 0.5f), cy = 88;
            boolean fue = dias != null && dias.optInt(i, 0) != 0;
            if (fue) {
                l.c.drawCircle(cx, cy, r, pincel(NEGRO));
                l.c.drawCircle(cx, cy, r * 0.8f, trazo(fondo(dias.optInt(i)), 1.6f));
            } else l.c.drawCircle(cx, cy, r - 0.8f, trazo(labio(color), 1.6f));
            texto(l, iniciales.substring(i, i + 1), cx, cy + 4.4f, 12, fue ? CLARO : NEGRO, ANGOSTA, 0, 30);
        }
        texto(l, d.optString("abajo"), l.w - 16, 135, 13, NEGRO, TEXTO, 1, l.w * 0.46f);
    }

    private static float pasoMes(float w) { return w < 280 ? 13 : 17; }

    /** El mes: cada día en su lugar, y negro el que fuiste. */
    private static void mes(WidgetDibujo.Lienzo l, JSONObject d, int color) {
        JSONArray fue = d.optJSONArray("mes");
        int primero = d.optInt("primero", 0), total = d.optInt("total", 31);
        float paso = pasoMes(l.w), x0 = l.w - 14 - paso * 7, y0 = 18;
        for (int i = 1; i <= total; i++) {
            int k = i - 1 + primero;
            float cx = x0 + (k % 7 + 0.5f) * paso, cy = y0 + (k / 7 + 0.5f) * paso;
            boolean si = false;
            for (int j = 0; fue != null && j < fue.length(); j++) if (fue.optInt(j) == i) si = true;
            l.c.drawCircle(cx, cy, paso * (si ? 0.41f : 0.32f), si ? pincel(NEGRO) : trazo(labio(color), 1.4f));
            if (si) l.c.drawCircle(cx, cy, 2, pincel(color));
        }
    }

    /** Dos discos: el que te pasó, más grande, y el tuyo detrás. */
    private static void duelo(WidgetDibujo.Lienzo l, JSONObject d, int color) {
        disco(l.c, l.w - 108, 92, 30, labio(color), goma(color), false);
        texto(l, "vos", l.w - 108, 96, 11, color, ANGOSTA, 0, 24);
        disco(l.c, l.w - 38, 58, 58, goma(color), labio(color), false);
        centro(l, "paso", d, l.w - 38, 58, 26, color);
    }

    /** Lo que la app manda en `cuerpo` y `detalle`, un dato por renglón: la meta o el récord ("" si no hay) y la serie ("3/4" o null). */
    static String[] metaYCuenta(JSONObject e) {
        String meta = "", cuenta = null;
        for (String s : (e.optString("cuerpo") + "\n" + e.optString("detalle")).split("\n")) {
            if (s.matches("Serie \\d+ de \\d+")) cuenta = s.substring(6).replace(" de ", "/");
            else if (meta.isEmpty() && !s.trim().isEmpty() && !s.startsWith("Descanso de") && !s.startsWith("Termina a") && !s.startsWith("Venís de")) meta = s.trim();
        }
        return new String[]{meta, cuenta};
    }

    /** El disco con la serie grande en el medio, para leerla de lejos: sin letras en la goma y con el centro más ancho. */
    static Bitmap discoConCuenta(Context ctx, int color, String cuenta, boolean pausa) {
        WidgetDibujo.fuentes(ctx);
        Bitmap b = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        int f = fondo(color);
        c.drawCircle(128, 128, 126, pincel(pausa ? Descanso.mezclar(f, NEGRO, 0.55f) : f));
        c.drawCircle(128, 128, 111, trazo(Descanso.mezclar(f, NEGRO, pausa ? 0.75f : 0.36f), 5));
        c.drawCircle(128, 128, 95, pincel(NEGRO));
        Paint t = pincel(f);
        t.setTypeface(ANGOSTA);
        t.setTextAlign(Paint.Align.CENTER);
        t.setTextSize(118);
        while (t.getTextSize() > 40 && t.measureText(cuenta) > 158) t.setTextSize(t.getTextSize() - 2);
        c.drawText(cuenta, 128, 128 + t.getTextSize() * 0.36f, t);
        return b;
    }

    /** El ícono grande de la Live Update de Android 16, que no acepta vistas propias. */
    static Bitmap discoSolo(Context ctx, int color, String centro) {
        WidgetDibujo.fuentes(ctx);
        Bitmap b = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        boolean pausa = "pausa".equals(centro);
        int f = fondo(color);
        disco(c, 96, 96, 94, pausa ? 0xFF15161D : f, pausa ? f : labio(f), true);
        if (centro != null) icono(c, centro, 96, 96, 44, f);
        return b;
    }
}

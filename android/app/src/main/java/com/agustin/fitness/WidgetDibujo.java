package com.agustin.fitness;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.CornerPathEffect;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Build;
import android.os.SystemClock;
import android.text.TextPaint;
import android.text.TextUtils;

import androidx.core.content.res.ResourcesCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * LOS CINCO WIDGETS DE MODUS FIT (22/12/2026; pedido: "tener máximo 5, pero que
 * sean útiles y diferencien a la app… que todos tengan estos colores como
 * primarios: ese medio negro azulado y ese verde raro… que haya más negro que
 * ese verde").
 *   hoy       Lo que toca hoy y el botón que arranca la sesión; entrenando, la
 *             serie que sigue con su meta.
 *   descanso  Tiempos para arrancar el reloj del descanso, sin abrir la app.
 *   sup       Suplementos: se tocan y quedan anotados (sup1, el bloque suelto
 *             de los APK anteriores).
 *   semana    Los días que fuiste contra los planeados; más grande suma la
 *             racha, el volumen y el último récord.
 *   kettle    Kettle con algo tuyo para decirte.
 * Los colores salen medidos del ícono: NEGRO es su fondo (85 % de la imagen) y
 * VERDE su mancuerna (12 %). El verde va sólo en el dato o en lo que se toca.
 * El único otro color es ORO, y sólo en la copa de un récord.
 *
 * Acá están las cuentas y las piezas comunes. Cómo se ve cada uno está en
 * WidgetDiscos (cortado en piezas, como la mancuerna del ícono). Todo se dibuja
 * en dp: el lienzo ya viene escalado.
 */
public final class WidgetDibujo {
    private WidgetDibujo() {}

    static final int NEGRO = 0xFF0A0A0F, VERDE = 0xFF1D9371;
    // El negro del ícono, aclarado sin salirse de su tono: lo hundido y lo apagado.
    static final int NEGRO2 = 0xFF1A1B24, NEGRO3 = 0xFF2B2D39, CANTO = 0xFF22232E;
    static final int VERDE_HONDO = 0xFF11483A;
    static final int CLARO = 0xFFF1F4F3, SUAVE = 0xFFA3A8B3, ORO = 0xFFE2BC62;

    /** Lo que ModusWidget necesita para armar el widget alrededor de la imagen. */
    static final class Plano {
        Bitmap bmp;
        String raiz = "abrir";              // qué hace el widget entero al tocarlo
        String dice = "Modus Fit";          // lo que lee TalkBack
        int filas = 0;                      // las zonas: hasta 4 filas de hasta 5
        int[] cols = {0, 0, 0, 0};
        int pl, pt, pr, pb;                 // el margen del bloque de zonas, en px
        String[] acciones = new String[20]; // fila * 5 + columna
        String[] rotulos = new String[20];  // lo que lee TalkBack en cada zona
        boolean crono = false;              // el reloj en vivo (un Chronometer)
        long cronoBase;
        boolean cronoBaja = true;
        String cronoFormato = null;
        int cl, ct, cr, cb;                 // su caja, en px
        float cronoTam;
        int cronoColor = CLARO;
        Mazo mazo;                          // los consejos de Kettle, para deslizar (KettleMazo)
    }

    /** Las tarjetas de Kettle, ya dibujadas, y dónde van, en px. */
    static final class Mazo {
        int x, y, w, h;
        final List<Bitmap> tarjetas = new ArrayList<>();
        final List<String> textos = new ArrayList<>();
    }

    static Typeface ANGOSTA, TEXTO;

    static void fuentes(Context ctx) {
        if (ANGOSTA != null) return;
        try { ANGOSTA = ResourcesCompat.getFont(ctx, R.font.mona_angosta); } catch (Exception e) { /* la del sistema */ }
        try { TEXTO = ResourcesCompat.getFont(ctx, R.font.mona_texto); } catch (Exception e) { /* la del sistema */ }
        if (ANGOSTA == null) ANGOSTA = Typeface.create("sans-serif-condensed", Typeface.BOLD);
        if (TEXTO == null) TEXTO = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    }

    // ══ EL LIENZO ═══════════════════════════════════════════════════════
    /** Dónde se dibuja: el tamaño y el radio en dp, y el plano que se va armando. */
    static final class Lienzo {
        Canvas c;
        Plano p;
        float w, h, r, d;
        boolean trasluz;
        /** Un bloque, media fila, y si hay alto para más de una fila. */
        boolean uno() { return w < 115; }
        boolean media() { return w < 215; }
        boolean alto() { return h >= 140; }
        /** El color de una placa: con "traslúcido" deja ver el fondo de pantalla. */
        int placa(int color) {
            // Lo que falta (rayitas, el fondo de un ícono), en blanco suave: en gris se perdía.
            if (trasluz && color == NEGRO3) return 0x40FFFFFF;
            return trasluz && (color == NEGRO || color == NEGRO2) ? (color & 0xFFFFFF) | 0xB8000000 : color;
        }

        void zonas(float x0, float y0, float x1, float y1, int... cols) {
            p.filas = cols.length;
            for (int i = 0; i < cols.length; i++) p.cols[i] = cols[i];
            p.pl = Math.round(x0 * d); p.pt = Math.round(y0 * d);
            p.pr = Math.round((w - x1) * d); p.pb = Math.round((h - y1) * d);
        }
        void zona(int fila, int col, String accion, String rotulo) { p.acciones[fila * 5 + col] = accion; p.rotulos[fila * 5 + col] = rotulo; }

        /** El reloj en vivo, o el mismo número dibujado si no corre. x: el borde izquierdo o el centro. */
        void reloj(Reloj v, float x, float cy, float tam, int color, boolean centrado, boolean quieto) {
            if (v.pausa || quieto) {
                texto(this, v.fijo, x, cy + tam * 0.36f, tam, color, ANGOSTA, centrado ? 0 : -1, 400);
                return;
            }
            // El Chronometer no acepta la letra de la app: va con la angosta del
            // sistema, en una caja a la medida para que quede donde va.
            Paint m = new Paint();
            m.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD));
            m.setTextSize(tam);
            // La caja deja lugar para el signo también mientras baja: sin alarmas
            // exactas Android avisa tarde y el reloj sigue de largo ("−00:12").
            float cifras = m.measureText(v.fin ? "+00:00" : "00:00") + 4, ancho = m.measureText("+00:00") + 6;
            float medio = centrado ? x : x - 2 + cifras / 2f, x0 = medio - ancho / 2f;
            p.crono = true;
            p.cronoBase = SystemClock.elapsedRealtime() + (v.termina - v.ahora);
            p.cronoBaja = !v.fin;
            p.cronoFormato = v.fin ? "+%s" : null;
            p.cronoTam = tam * d;
            p.cronoColor = color;
            p.cl = Math.round(x0 * d); p.cr = Math.round((x0 + ancho) * d);
            p.ct = Math.round((cy - tam * 0.8f) * d); p.cb = Math.round((cy + tam * 0.8f) * d);
        }
    }

    static Paint pincel(int color) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        return p;
    }

    static Paint trazo(int color, float ancho) {
        Paint p = pincel(color);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(ancho);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        return p;
    }

    private static Paint letra(int color, float tam, Typeface tf) {
        Paint p = pincel(color);
        p.setFlags(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG | Paint.LINEAR_TEXT_FLAG);
        p.setTextSize(tam);
        p.setTypeface(tf);
        return p;
    }

    static float ancho(String s, float tam, Typeface tf) { return letra(0, tam, tf).measureText(s == null ? "" : s); }

    /**
     * Un renglón. lado: -1 desde x, 0 centrado en x, 1 hasta x. Se achica hasta
     * tres cuartos (nunca menos de 10,5) y, si no entra, se corta con "…".
     */
    static float texto(Lienzo l, String s, float x, float base, float tam, int color, Typeface tf, int lado, float max) {
        if (s == null || s.isEmpty()) return 0;
        Paint p = letra(color, tam, tf);
        float piso = Math.min(tam, Math.max(10.5f, tam * 0.6f));
        while (p.getTextSize() > piso && p.measureText(s) > max) p.setTextSize(p.getTextSize() - 0.5f);
        if (p.measureText(s) > max) s = TextUtils.ellipsize(s, new TextPaint(p), Math.max(max, 1), TextUtils.TruncateAt.END).toString();
        float an = p.measureText(s);
        l.c.drawText(s, lado < 0 ? x : lado == 0 ? x - an / 2f : x - an, base, p);
        return an;
    }

    /** El primero que entra entero en "max"; si ninguno, el último. */
    static String queEntre(float tam, float max, String... opciones) {
        for (String s : opciones) if (ancho(s, tam, TEXTO) <= max) return s;
        return opciones[opciones.length - 1];
    }

    /**
     * El título de una fila con su renglón de abajo. Un nombre largo va en dos
     * renglones antes que cortado con "…".
     */
    static void cabeza(Lienzo l, String grande, String chico, float x, float cy, float tam, int color, float libre) {
        if (ancho(grande, Math.max(17, tam * 0.68f), ANGOSTA) > libre && l.h >= 66 && grande.indexOf(' ') > 0) {
            float alto = parrafo(l, grande, x, cy - 31, libre, 37, 17.5f, 13, color, ANGOSTA, -1, 0);
            if (alto > 0) { texto(l, chico, x, cy + 25, 12, SUAVE, TEXTO, -1, libre); return; }
            // En tres renglones, el nombre va solo.
            float caja = Math.min(l.h - 14, 70);
            if (parrafo(l, grande, x, cy - caja / 2f, libre, caja, 17, 13, color, ANGOSTA, -1, 0) > 0) return;
        }
        texto(l, grande, x, cy + 2, tam, color, ANGOSTA, -1, libre);
        texto(l, chico, x, cy + 20, 12.5f, SUAVE, TEXTO, -1, libre);
    }

    /** Lo que no se separa al cambiar de renglón ("9 × 72,5 kg", "4 de 4"), con espacios duros. */
    private static String pegado(String s) {
        return s.trim().replaceAll(" × ", "\u00A0×\u00A0").replaceAll("(\\d) (kg|lb|reps?|min|de|ejercicios?|días?|semanas?)(?![\\p{L}])", "$1\u00A0$2").replaceAll("(\\d\u00A0de) (\\d)", "$1\u00A0$2");
    }

    /** Los renglones, parejos: el ancho más chico que no suma ninguno. */
    static List<String> renglones(String s, Paint p, float max) {
        List<String> r = cortar(s, p, max);
        for (float m = max * 0.96f; r.size() > 1 && m > max * 0.5f; m -= max * 0.04f) {
            List<String> otro = cortar(s, p, m);
            if (otro.size() > r.size()) break;
            boolean entra = true;
            for (String x : otro) if (p.measureText(x) > max) entra = false;
            if (entra) r = otro;
        }
        return r;
    }

    private static List<String> cortar(String s, Paint p, float max) {
        List<String> out = new ArrayList<>();
        String r = "";
        // No "\\s": en Android también es el espacio duro, y partía lo pegado.
        for (String palabra : pegado(s).split("[ \\t\\n]+")) {
            String t = r.isEmpty() ? palabra : r + " " + palabra;
            if (p.measureText(t) <= max || r.isEmpty()) r = t;
            else { out.add(r); r = palabra; }
        }
        if (!r.isEmpty()) out.add(r);
        return out;
    }

    /** Un texto en varios renglones, lo más grande que entre; devuelve su alto, o 0 si no entra ni en el piso. */
    static float parrafo(Lienzo l, String s, float x, float y0, float max, float altoMax, float tam, float piso, int color, Typeface tf, int lado, int vertical) {
        if (s == null || s.trim().isEmpty()) return 0;
        for (float t = tam; t >= piso; t -= 0.5f) {
            Paint p = letra(color, t, tf);
            List<String> rs = renglones(s, p, max);
            float inter = t * (tf == ANGOSTA ? 1.08f : 1.3f), alto = inter * (rs.size() - 1) + t;
            boolean entra = alto <= altoMax;
            for (String r : rs) if (p.measureText(r) > max) entra = false;
            if (!entra) continue;
            float y = y0 + (vertical < 0 ? 0 : vertical == 0 ? (altoMax - alto) / 2f : altoMax - alto) + t * 0.8f;
            for (String r : rs) {
                float an = p.measureText(r);
                l.c.drawText(r, lado < 0 ? x : lado == 0 ? x - an / 2f : x - an, y, p);
                y += inter;
            }
            return alto;
        }
        return 0;
    }

    static String min(long seg) {
        long s = Math.max(0, seg);
        return (s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
    }

    static int entre(int v, int a, int b) { return Math.max(a, Math.min(b, v)); }

    static String mayuscula(String s) { return s == null || s.isEmpty() ? "" : s.substring(0, 1).toUpperCase() + s.substring(1); }

    static String miles(long n) {
        String s = String.valueOf(Math.abs(n));
        StringBuilder o = new StringBuilder();
        for (int i = 0; i < s.length(); i++) { if (i > 0 && (s.length() - i) % 3 == 0) o.append('.'); o.append(s.charAt(i)); }
        return o.toString();
    }

    /** El radio de las esquinas: el que pone cada teléfono (Android 12+), como pide la guía de widgets. */
    private static float radio(Context ctx, float d) {
        float r = 22;
        if (Build.VERSION.SDK_INT >= 31) {
            try { r = ctx.getResources().getDimension(android.R.dimen.system_app_widget_background_radius) / d; } catch (Exception e) { /* el de siempre */ }
        }
        return Math.max(12, Math.min(r, 32));
    }

    /**
     * @param hoy     la fecha de hoy (AAAA-MM-DD); en una vista previa, la del estado de muestra
     * @param tomas   las tomas de hoy: { id: [n, t] }
     * @param vivo    el descanso en curso (Descanso.leer) o null
     * @param indice  cuál de los suplementos le toca a un bloque suelto, o cuál de los consejos se ve
     * @param quieto  true en una vista previa: el reloj se dibuja en la imagen
     */
    public static Plano plano(Context ctx, String tipo, int w, int h, JSONObject estado, String hoy, JSONObject tomas, JSONObject vivo, int indice, boolean quieto, boolean trasluz) {
        return plano(ctx, tipo, w, h, estado, hoy, tomas, vivo, indice, quieto, trasluz, false);
    }

    /** @param mazo los consejos de Kettle van aparte (Plano.mazo), para deslizarlos */
    static Plano plano(Context ctx, String tipo, int w, int h, JSONObject estado, String hoy, JSONObject tomas, JSONObject vivo, int indice, boolean quieto, boolean trasluz, boolean mazo) {
        fuentes(ctx);
        Lienzo l = new Lienzo();
        l.d = ctx.getResources().getDisplayMetrics().density;
        w = Math.max(w, 8);
        h = Math.max(h, 8);
        l.p = new Plano();
        l.p.bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        l.c = new Canvas(l.p.bmp);
        l.c.scale(l.d, l.d);
        l.w = w / l.d;
        l.h = h / l.d;
        l.r = Math.min(radio(ctx, l.d), Math.min(l.w, l.h) / 2f);
        l.trasluz = trasluz;
        if (estado == null) estado = new JSONObject();
        if (tomas == null) tomas = new JSONObject();
        if ("sup".equals(tipo) || "sup1".equals(tipo)) {
            Sups s = new Sups(estado, tomas, hoy, indice);
            boolean suelto = "sup1".equals(tipo);
            WidgetDiscos.suplementos(l, s, suelto);
        } else if ("descanso".equals(tipo)) {
            Tiempos t = new Tiempos(estado);
            Reloj v = vivo == null ? null : new Reloj(vivo);
            WidgetDiscos.descanso(l, t, v, quieto);
        } else if (tipo.startsWith("semana")) {
            Semana s = new Semana(estado, hoy);
            if (tipo.length() > 7) s.foco = tipo.substring(7);
            WidgetDiscos.semana(l, s);
        } else if ("kettle".equals(tipo)) {
            Dicho k = new Dicho(estado, hoy);
            l.p.raiz = "abrir:kettle";
            l.p.dice = "Kettle: " + k.texto;
            WidgetDiscos.kettle(l, k, indice, mazo);
        } else {
            Dia e = new Dia(estado, hoy);
            l.p.raiz = e.accion;
            l.p.dice = e.dice();
            WidgetDiscos.hoy(l, e);
        }
        return l.p;
    }

    // ══ LOS DATOS ═══════════════════════════════════════════════════════
    // La app manda una agenda de ocho días y el teléfono elige por la fecha:
    // aunque no la abras, mañana el widget dice lo de mañana.

    /** Lo de hoy: qué toca, cómo venís y, entrenando, la serie que sigue. */
    static final class Dia {
        boolean vacio, descansa, sesion, listo;
        String fecha, dia = "", key = "", titulo = "", accion = "abrir";
        String cuando = "", viene = "";       // lo próximo, en un día de descanso
        int faltanDias = 0;
        int ej, min, series, hechas;           // ej: todos, aunque "lista" traiga doce
        String sigueEj = "", sigueSerie = "", sigueMeta = "";
        JSONArray lista, por;                 // por: las series que van en cada uno
        List<JSONObject> vienen = new ArrayList<>();

        Dia(JSONObject estado, String hoy) {
            fecha = hoy;
            JSONArray agenda = estado.optJSONArray("agenda");
            JSONObject e = null;
            int idx = -1;
            for (int i = 0; agenda != null && i < agenda.length(); i++) {
                JSONObject a = agenda.optJSONObject(i);
                if (a != null && hoy.equals(a.optString("f"))) { e = a; idx = i; break; }
            }
            if (e == null) { vacio = true; return; }
            dia = e.optString("dia", "");
            key = e.optString("key", "");
            for (int j = idx + 1; j < agenda.length(); j++) {
                JSONObject a = agenda.optJSONObject(j);
                if (a == null || a.optString("key", "").isEmpty()) continue;
                try { a.put("_cuando", j == idx + 1 ? "Mañana" : mayuscula(a.optString("dia", ""))); } catch (Exception x) { /* sin cuándo */ }
                if (vienen.isEmpty()) { cuando = a.optString("_cuando"); viene = a.optString("titulo", ""); faltanDias = j - idx; }
                vienen.add(a);
            }
            if (key.isEmpty()) { descansa = true; return; }
            titulo = e.optString("titulo", "");
            ej = e.optInt("ej", 0); min = e.optInt("min", 0); series = e.optInt("series", 0);
            lista = e.optJSONArray("lista");
            JSONObject ahora = hoy.equals(estado.optString("fecha")) ? estado.optJSONObject("ahora") : null;
            sesion = ahora != null && ahora.optBoolean("sesion", false);
            listo = ahora != null && ahora.optBoolean("listo", false) && !sesion;
            hechas = ahora == null ? 0 : ahora.optInt("hechas", 0);
            por = ahora == null ? null : ahora.optJSONArray("por");
            JSONObject s = sesion ? ahora.optJSONObject("sigue") : null;
            if (s != null) {
                sigueEj = s.optString("ej", "");
                sigueSerie = "Serie " + s.optInt("n", 1) + " de " + s.optInt("de", 1);
                sigueMeta = s.optString("meta", "");
            }
            accion = listo || sesion ? "abrir:rutina" : "abrir:iniciar:" + hoy + ":" + key;
        }

        String cuanto() { return ej <= 0 ? "" : ej + (ej == 1 ? " ejercicio" : " ejercicios") + (min > 0 ? ", " + min + " min" : ""); }
        String cuantoCorto() { return min > 0 ? min + " min" : ej > 0 ? ej + " ej." : ""; }
        /** El título grande y el renglón de abajo, según cómo está el día. */
        String grande() { return vacio ? "Abrí la app" : descansa ? "Descanso" : sesion && !sigueEj.isEmpty() ? sigueEj : titulo; }
        /** El renglón de abajo, entero o su versión corta si no entra. */
        String chico(float libre) { return queEntre(12.5f, libre, chico(false), chico(true)); }
        String chico(boolean corto) {
            if (vacio) return corto ? "y ves tu día" : "Hace días que no la abrís: ahí se pone al día";
            if (descansa) return viene.isEmpty() ? "Sin días cargados" : cuando + ", " + viene;
            if (sesion) return sigueEj.isEmpty() ? hechas + " de " + series + " series" : corto || sigueMeta.isEmpty() ? sigueSerie : sigueSerie + ", " + sigueMeta;
            if (listo) return corto ? "Listo" : "Listo por hoy, " + cuantas();
            return corto ? cuantoCorto() : cuanto();
        }
        String cuantas() { return hechas == 1 ? "1 serie" : hechas + " series"; }
        String boton() { return listo ? "Listo" : sesion ? "Seguir" : vacio ? "Abrir" : "Empezar"; }
        String icono() { return listo ? "tilde" : "play"; }
        String dice() { return vacio ? "Modus Fit. Abrí la app para ver tu día" : descansa ? "Hoy, descanso. " + chico(false) : (sesion ? "Entrenando. " : "Hoy, ") + grande() + ". " + chico(false) + (listo ? "" : ". Tocá para " + boton().toLowerCase()); }

        /** Las series de cada ejercicio, y cuántas van en total (en orden). */
        int[] seriesPorEjercicio() {
            int n = lista == null ? 0 : lista.length();
            int[] out = new int[n];
            for (int i = 0; i < n; i++) { JSONObject x = lista.optJSONObject(i); out[i] = x == null ? 0 : entre(x.optInt("s", 0), 0, 9); }
            return out;
        }
        /** Las que van en el ejercicio i; sin el detalle (una web anterior), se reparten en orden. */
        int van(int i) {
            int[] s = seriesPorEjercicio();
            if (i < 0 || i >= s.length) return 0;
            // Terminado con series sin hacer: se llenan sólo las que hiciste.
            if (por != null) return entre(por.optInt(i, 0), 0, s[i]);
            if (listo) return s[i];
            int q = hechas;
            for (int k = 0; k < i; k++) q -= s[k];
            return entre(q, 0, s[i]);
        }
        /** Entrenando: después del que sigue, los que faltan (de ahí en adelante y después los de antes). */
        List<Integer> faltan() {
            List<Integer> out = new ArrayList<>();
            int n = lista == null ? 0 : lista.length(), ahora = -1;
            for (int i = 0; i < n; i++) { JSONObject x = lista.optJSONObject(i); if (x != null && sigueEj.equals(x.optString("n"))) { ahora = i; break; } }
            int[] s = seriesPorEjercicio();
            for (int k = 1; k <= n; k++) { int i = (Math.max(ahora, -1) + k + n) % n; if (i != ahora && van(i) < s[i]) out.add(i); }
            return out;
        }
    }

    /** Los suplementos: cada uno con sus tomas de hoy y las de los últimos siete días. */
    static final class Sups {
        static final class Uno { String id, nombre, forma; int dosis, van; float[] siete = new float[7]; boolean lleno() { return van >= dosis; } float parte() { return Math.min(1f, (float) van / dosis); }
            String rotulo() { return nombre + (lleno() ? ", tomado" : dosis > 1 ? ", " + van + " de " + dosis : ", sin tomar"); } }
        final List<Uno> lista = new ArrayList<>();
        final int indice;
        int hechos = 0;
        final String[] letras = new String[7];

        Sups(JSONObject estado, JSONObject tomas, String hoy, int indice) {
            this.indice = indice;
            JSONObject s = estado.optJSONObject("sup");
            JSONArray a = s == null ? null : s.optJSONArray("lista");
            JSONObject todas = estado.optJSONObject("_tomas");
            if (todas == null && s != null) todas = s.optJSONObject("tomas");
            for (int k = 0; k < 7; k++) letras[k] = "LMMJVSD".substring(WidgetAcciones.diaDeLaSemana(WidgetAcciones.masDias(hoy, k - 6))).substring(0, 1);
            for (int i = 0; a != null && i < a.length(); i++) {
                JSONObject x = a.optJSONObject(i);
                if (x == null) continue;
                Uno u = new Uno();
                u.id = x.optString("id", ""); u.nombre = x.optString("nombre", ""); u.forma = x.optString("forma", "capsula"); u.dosis = Math.max(1, x.optInt("dosis", 1));
                u.van = veces(tomas, u.id);
                for (int k = 0; k < 7; k++) {
                    JSONObject dia = k == 6 ? tomas : todas == null ? null : todas.optJSONObject(WidgetAcciones.masDias(hoy, k - 6));
                    u.siete[k] = dia == null ? 0 : Math.min(1f, (float) veces(dia, u.id) / u.dosis);
                }
                if (u.lleno()) hechos++;
                lista.add(u);
            }
        }
        private static int veces(JSONObject dia, String id) { JSONArray a = dia.optJSONArray(id); return a == null ? 0 : Math.max(0, a.optInt(0, 0)); }
    }

    /** Los tiempos de descanso: los dos de Perfil y los que completan. */
    static final class Tiempos {
        private final int[] todos, tuyos;
        Tiempos(JSONObject estado) {
            JSONObject cfg = estado.optJSONObject("descanso");
            todos = enteros(cfg == null ? null : cfg.optJSONArray("tiempos"), new int[]{60, 90, 120, 180});
            tuyos = enteros(cfg == null ? null : cfg.optJSONArray("tuyos"), new int[]{90, 180});
        }
        private static int[] enteros(JSONArray a, int[] porDefecto) {
            if (a == null || a.length() == 0) return porDefecto;
            int[] out = new int[a.length()];
            for (int i = 0; i < out.length; i++) out[i] = Math.max(5, a.optInt(i, 60));
            return out;
        }
        /** k tiempos de menor a mayor: primero los tuyos, después los demás. */
        int[] elegir(int k) {
            List<Integer> l = new ArrayList<>();
            for (int t : tuyos) if (!l.contains(t) && l.size() < k) l.add(t);
            for (int t : todos) if (!l.contains(t) && l.size() < k) l.add(t);
            java.util.Collections.sort(l);
            int[] out = new int[l.size()];
            for (int i = 0; i < out.length; i++) out[i] = l.get(i);
            return out;
        }
        /** El que va en verde: tu descanso largo, el que más se usa. */
        int principal() { int m = 0; for (int t : tuyos) m = Math.max(m, t); return m; }
    }

    /** El descanso en curso. */
    static final class Reloj {
        final boolean fin, pausa;
        final long ahora = System.currentTimeMillis(), termina;
        final String fijo, titulo, estado, a1, i1, r1;
        final float parte;                    // cuánto falta, de 0 a 1 (en el momento de dibujar)
        Reloj(JSONObject v) {
            String est = v.optString("estado", "corre");
            fin = "fin".equals(est); pausa = "pausa".equals(est);
            termina = v.optLong("fin", ahora);
            long falta = pausa ? v.optInt("restante", 0) : Math.round((termina - ahora) / 1000.0);
            fijo = fin ? "+" + min((ahora - termina) / 1000) : min(falta);
            String t = v.optString("titulo", "");
            titulo = t.isEmpty() ? "Descanso" : t;
            estado = fin ? "Terminó, seguí" : pausa ? "En pausa" : titulo;
            a1 = fin ? "d:REINICIAR" : pausa ? "d:SEGUIR" : "d:PAUSAR";
            i1 = fin ? "reinicio" : pausa ? "play" : "pausa";
            r1 = fin ? "Reiniciar el descanso" : pausa ? "Seguir" : "Pausar";
            parte = fin ? 1 : Math.max(0, Math.min(1, falta / (float) Math.max(1, v.optInt("duracion", 90))));
        }
    }

    /** La semana de lunes a domingo, la racha y lo que suma el tamaño grande. */
    static final class Semana {
        final int[] series = new int[7];
        final boolean[] planeado = new boolean[7];
        int hoy, hechos, planeados, racha, max = 1;
        String foco = "";                     // "record", "racha" o "volumen": los widgets de antes
        boolean sinDatos, alDia;
        String volumen = "", unidad = "", cambio = "", record = "", recordEj = "";
        float[] columnas = null;

        Semana(JSONObject estado, String fecha) {
            String lunes = WidgetAcciones.lunesDe(fecha);
            hoy = WidgetAcciones.diaDeLaSemana(fecha);
            JSONObject t = estado.optJSONObject("tira");
            sinDatos = t == null;
            alDia = t != null && lunes.equals(t.optString("lunes"));
            JSONArray dias = alDia ? t.optJSONArray("dias") : null;
            for (int i = 0; dias != null && i < 7; i++) {
                JSONObject x = dias.optJSONObject(i);
                series[i] = x == null ? 0 : x.optInt("s", 0);
                if (series[i] > 0) hechos++;
                max = Math.max(max, series[i]);
            }
            planeados = t == null ? 0 : t.optInt("planeados", 0);
            // Con la app sin abrir desde la semana pasada, la racha sigue valiendo una semana más.
            racha = t == null ? 0 : alDia || WidgetAcciones.masDias(lunes, -7).equals(t.optString("lunes")) ? t.optInt("racha", 0) : 0;
            JSONArray agenda = estado.optJSONArray("agenda");
            for (int i = 0; agenda != null && i < agenda.length(); i++) {
                JSONObject a = agenda.optJSONObject(i);
                if (a == null || a.optString("key", "").isEmpty()) continue;
                for (int k = hoy; k < 7; k++) if (WidgetAcciones.masDias(lunes, k).equals(a.optString("f"))) planeado[k] = true;
            }
            JSONObject v = estado.optJSONObject("semanas");
            JSONArray vs = v == null || !lunes.equals(v.optString("lunes")) ? null : v.optJSONArray("v");
            if (vs != null && vs.length() > 1) {
                int n = vs.length();
                long tope = 1;
                for (int i = 0; i < n; i++) tope = Math.max(tope, vs.optLong(i, 0));
                columnas = new float[n];
                for (int i = 0; i < n; i++) columnas[i] = vs.optLong(i, 0) / (float) tope;
                volumen = miles(vs.optLong(n - 1, 0));
                unidad = v.optString("u", "kg");
            }
            JSONObject r = estado.optJSONObject("record");
            if (r != null) { record = r.optString("serie", ""); recordEj = r.optString("ej", ""); }
        }
        boolean cumplida() { return planeados > 0 && hechos >= planeados; }
        /** Lo que muestra un widget de antes en chico: { número, renglón de abajo }, o null. */
        String[] delFoco() {
            if ("record".equals(foco)) return record.isEmpty() ? new String[]{"Sin récord", "todavía"} : new String[]{record, recordEj};
            if ("racha".equals(foco)) return new String[]{String.valueOf(racha), racha == 1 ? "semana" : "semanas"};
            if ("volumen".equals(foco)) return volumen.isEmpty() ? new String[]{"0", "esta semana"} : new String[]{volumen, unidad + " esta semana"};
            return null;
        }
        /** El récord sin la unidad si entero no entra con esa letra. */
        String recordEn(float tam, float max) { return ancho(record, tam, ANGOSTA) <= max ? record : record.replaceAll("[\\s\u00a0](kg|lb)$", ""); }
        String rotulo() { return planeados > 0 ? "semana" : hechos == 1 ? "día" : "días"; }
        String cuenta() { return planeados > 0 ? hechos + "/" + planeados : String.valueOf(hechos); }
        String rachaTexto() { return racha >= 2 ? racha + " semanas seguidas" : cumplida() ? "Semana cumplida" : "Esta semana"; }
        String dice() { String[] f = delFoco(); return f != null ? mayuscula(foco) + ": " + f[0] + ", " + f[1] : "Esta semana, " + hechos + (planeados > 0 ? " de " + planeados : "") + " días" + (racha >= 2 ? ", " + racha + " semanas seguidas" : ""); }
    }

    /** Lo que dice Kettle y con qué cara. La app manda la frase; si quedó vieja, sale de la agenda. */
    static final class Dicho {
        static final int NORMAL = 0, CONTENTO = 1, DORMIDO = 2, FUERZA = 3;
        String texto, corto;
        /** Todo lo que tiene para decir hoy, en orden; el primero es `texto`. */
        final List<String> textos = new ArrayList<>();
        int cara = NORMAL;
        Dicho(JSONObject estado, String hoy) {
            Dia d = new Dia(estado, hoy);
            JSONObject k = hoy.equals(estado.optString("fecha")) ? estado.optJSONObject("kettle") : null;
            if (d.vacio) { corto = "¿Vamos?"; texto = "Abrí la app y te digo cómo venís."; }
            else if (d.sesion) { cara = FUERZA; corto = d.sigueEj.isEmpty() ? "Dale, seguí" : d.sigueEj; texto = d.sigueEj.isEmpty() ? "Vas " + d.hechas + " de " + d.series + " series." : "Sigue " + d.sigueEj + ", " + d.sigueSerie.toLowerCase() + "."; }
            else if (d.listo) { cara = CONTENTO; corto = "Día hecho"; texto = d.titulo + " hecho" + (d.viene.isEmpty() ? "." : ". " + d.cuando + (d.faltanDias == 1 ? ", " : " toca ") + d.viene + "."); }
            else if (d.descansa) { cara = DORMIDO; corto = "Hoy, descanso"; texto = "Hoy descansás" + (d.viene.isEmpty() ? "." : ". " + d.cuando + (d.faltanDias == 1 ? ", " : " toca ") + d.viene + "."); }
            else { corto = "Hoy, " + d.titulo; texto = "Hoy toca " + d.titulo + (d.cuanto().isEmpty() ? "." : ": " + d.cuanto() + "."); }
            String dicho = k == null ? "" : k.optString("texto", "").trim();
            String delDia = texto;
            // En plena sesión manda la serie que sigue.
            if (!dicho.isEmpty() && !d.sesion) texto = dicho;
            textos.add(texto);
            if (d.vacio || d.sesion) return;
            // Los demás consejos, mientras valgan: cada uno trae hasta qué día.
            if (!textos.contains(delDia)) textos.add(delDia);
            JSONObject todo = estado.optJSONObject("kettle");
            JSONArray lista = todo == null ? null : todo.optJSONArray("lista");
            for (int i = 0; lista != null && i < lista.length() && textos.size() < 5; i++) {
                JSONObject c = lista.optJSONObject(i);
                String t = c == null ? "" : c.optString("t", "").trim();
                if (!t.isEmpty() && hoy.compareTo(c.optString("h", "")) <= 0 && !textos.contains(t)) textos.add(t);
            }
        }
    }

    // ══ KETTLE ══════════════════════════════════════════════════════════
    /** La pesa rusa de AvatarProfe (App.jsx), en el verde del ícono. Caja de 32 × 32. */
    static void kettle(Canvas c, float cx, float cy, float tam, int cara) {
        c.save();
        c.translate(cx - tam / 2f, cy - tam / 2f);
        c.scale(tam / 32f, tam / 32f);
        Path q = new Path();
        q.moveTo(10.6f, 12.4f); q.lineTo(10.6f, 9); q.quadTo(10.6f, 3.6f, 16, 3.6f); q.quadTo(21.4f, 3.6f, 21.4f, 9); q.lineTo(21.4f, 12.4f);
        c.drawPath(q, trazo(0xFF15755A, 3.4f));
        q = new Path();
        q.moveTo(16, 9.4f); q.cubicTo(7.8f, 9.4f, 3.4f, 14.6f, 3.4f, 20.6f); q.cubicTo(3.4f, 26.8f, 8.6f, 30.6f, 16, 30.6f);
        q.cubicTo(23.4f, 30.6f, 28.6f, 26.8f, 28.6f, 20.6f); q.cubicTo(28.6f, 14.6f, 24.2f, 9.4f, 16, 9.4f); q.close();
        c.drawPath(q, pincel(VERDE));
        q = new Path(); q.moveTo(7.4f, 15); q.quadTo(11, 12.2f, 15, 11.8f);
        c.drawPath(q, trazo(0x66FFFFFF, 1.3f));
        Paint cachete = pincel(0x3DFFFFFF), tinta = pincel(NEGRO), linea = trazo(NEGRO, 1.5f);
        c.drawOval(new RectF(6.3f, 21.9f, 10.9f, 24.9f), cachete);
        c.drawOval(new RectF(21.1f, 21.9f, 25.7f, 24.9f), cachete);
        if (cara == Dicho.CONTENTO) {
            c.drawArc(new RectF(9.8f, 17.6f, 14.2f, 22.4f), 190, 160, false, linea);
            c.drawArc(new RectF(17.8f, 17.6f, 22.2f, 22.4f), 190, 160, false, linea);
            q = new Path(); q.moveTo(12.6f, 23.8f); q.lineTo(19.4f, 23.8f); q.quadTo(18.6f, 28, 16, 28); q.quadTo(13.4f, 28, 12.6f, 23.8f); q.close();
            c.drawPath(q, tinta);
        } else if (cara == Dicho.DORMIDO) {
            c.drawArc(new RectF(9.8f, 17, 14.2f, 21.4f), 10, 160, false, linea);
            c.drawArc(new RectF(17.8f, 17, 22.2f, 21.4f), 10, 160, false, linea);
            c.drawOval(new RectF(14.9f, 24.2f, 17.1f, 26.2f), tinta);
        } else {
            c.drawOval(new RectF(9.9f, 17.1f, 14.1f, 22.1f), tinta);
            c.drawOval(new RectF(17.9f, 17.1f, 22.1f, 22.1f), tinta);
            c.drawCircle(12.7f, 18.7f, 0.75f, pincel(Color.WHITE));
            c.drawCircle(20.7f, 18.7f, 0.75f, pincel(Color.WHITE));
            if (cara == Dicho.FUERZA) {
                c.drawLine(9.4f, 15.2f, 13.8f, 16.4f, linea);
                c.drawLine(22.6f, 15.2f, 18.2f, 16.4f, linea);
                c.drawLine(13.6f, 25.4f, 18.4f, 25.4f, linea);
            } else {
                q = new Path(); q.moveTo(13, 24.2f); q.quadTo(16, 27.4f, 19, 24.2f);
                c.drawPath(q, linea);
            }
        }
        c.restore();
    }

    // ══ LAS FORMAS ══════════════════════════════════════════════════════
    // En una caja de 24 × 24, como IconoSuplemento en App.jsx: si cambiás una,
    // cambiala allá.
    static void icono(Canvas c, String forma, float cx, float cy, float tam, int color) {
        float s = tam / 24f;
        c.save();
        c.translate(cx - tam / 2f, cy - tam / 2f);
        c.scale(s, s);
        Paint f = pincel(color);
        Paint t = trazo(color, 2f);
        Path q = new Path();
        if ("scoop".equals(forma)) {
            q.moveTo(3, 9); q.lineTo(14, 9); q.lineTo(14, 12.5f);
            q.arcTo(new RectF(3, 7, 14, 18), 0, 180);
            q.close();
            c.drawPath(q, f);
            t.setStrokeWidth(2.4f);
            c.drawLine(14.5f, 10.5f, 21, 10.5f, t);
        } else if ("pastilla".equals(forma)) {
            c.drawCircle(12, 12, 8, t);
            c.drawLine(6.5f, 17.5f, 17.5f, 6.5f, t);
        } else if ("shaker".equals(forma)) {
            q.moveTo(7, 8.5f); q.lineTo(17, 8.5f); q.lineTo(16, 21); q.lineTo(8, 21); q.close();
            f.setPathEffect(new CornerPathEffect(1f));
            c.drawPath(q, f);
            f.setPathEffect(null);
            c.drawRoundRect(new RectF(6, 4.5f, 18, 7.5f), 1, 1, f);
            c.drawRoundRect(new RectF(10, 2, 14, 4.5f), 1, 1, f);
        } else if ("gota".equals(forma)) {
            q.moveTo(12, 3);
            q.cubicTo(15.5f, 7.3f, 18, 10.4f, 18, 13.6f);
            q.arcTo(new RectF(6, 7.6f, 18, 19.6f), 0, 180);
            q.cubicTo(6, 10.4f, 8.5f, 7.3f, 12, 3);
            q.close();
            c.drawPath(q, f);
        } else if ("play".equals(forma)) {
            q.moveTo(8, 5); q.lineTo(8, 19); q.lineTo(19, 12); q.close();
            f.setPathEffect(new CornerPathEffect(1.6f));
            c.drawPath(q, f);
        } else if ("pausa".equals(forma)) {
            c.drawRoundRect(new RectF(6.5f, 5.5f, 10.5f, 18.5f), 1.3f, 1.3f, f);
            c.drawRoundRect(new RectF(13.5f, 5.5f, 17.5f, 18.5f), 1.3f, 1.3f, f);
        } else if ("cruz".equals(forma)) {
            t.setStrokeWidth(2.4f);
            c.drawLine(7, 7, 17, 17, t);
            c.drawLine(17, 7, 7, 17, t);
        } else if ("tilde".equals(forma)) {
            t.setStrokeWidth(2.7f);
            q.moveTo(5.5f, 12.5f); q.lineTo(10, 17); q.lineTo(18.5f, 7.5f);
            c.drawPath(q, t);
        } else if ("reinicio".equals(forma)) {
            t.setStrokeWidth(2.3f);
            c.drawArc(new RectF(5, 5, 19, 19), -50, 300, false, t);
            q.moveTo(13.2f, 4.2f); q.lineTo(9.9f, 8.1f); q.lineTo(8.3f, 3.2f); q.close();
            f.setPathEffect(new CornerPathEffect(0.8f));
            c.drawPath(q, f);
        } else if ("luna".equals(forma)) {
            q.addCircle(12, 12, 8.5f, Path.Direction.CW);
            Path m = new Path();
            m.addCircle(16, 8.6f, 7, Path.Direction.CW);
            q.op(m, Path.Op.DIFFERENCE);
            c.drawPath(q, f);
        } else if ("mas".equals(forma)) {
            t.setStrokeWidth(3f);
            c.drawLine(12, 5.5f, 12, 18.5f, t);
            c.drawLine(5.5f, 12, 18.5f, 12, t);
        } else if ("copa".equals(forma)) {
            q.moveTo(7, 4); q.lineTo(17, 4); q.lineTo(17, 9); q.arcTo(new RectF(7, 4, 17, 14), 0, 180); q.close();
            c.drawPath(q, f);
            t.setStrokeWidth(1.8f);
            c.drawArc(new RectF(3.5f, 4.8f, 9, 10.8f), 90, 180, false, t);
            c.drawArc(new RectF(15, 4.8f, 20.5f, 10.8f), -90, 180, false, t);
            c.drawRect(11, 13.5f, 13, 18, f);
            c.drawRoundRect(new RectF(8, 17.5f, 16, 20), 1, 1, f);
        } else { // la cápsula: mitad llena, mitad contorno
            c.rotate(-35, 12, 12);
            RectF rr = new RectF(2.5f, 8, 21.5f, 16);
            c.save();
            c.clipRect(2.5f, 7, 12, 17);
            c.drawRoundRect(rr, 4, 4, f);
            c.restore();
            c.drawRoundRect(rr, 4, 4, t);
        }
        c.restore();
    }
}

package com.agustin.fitness;

import static com.agustin.fitness.WidgetDibujo.*;

import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;

import org.json.JSONObject;

/**
 * EL ESTILO ESFERA (22/12/2026). Un solo panel negro con un instrumento
 * redondo, el reloj de pared del gimnasio: la sesión es un aro con un tramo por
 * ejercicio, la semana uno de siete tramos, cada suplemento uno con sus tomas y
 * cada descanso un arco tan largo como su tiempo. El verde es el tramo hecho y
 * el disco que se toca.
 */
final class WidgetEsfera {
    private WidgetEsfera() {}

    private static final float M = 14;
    private static final int PISTA = 0xFF333644;

    private static void panel(Lienzo l) {
        RectF q = new RectF(0, 0, l.w, l.h);
        l.c.drawRoundRect(q, l.r, l.r, pincel(l.placa(NEGRO)));
        q.inset(0.5f, 0.5f);
        l.c.drawRoundRect(q, l.r - 0.5f, l.r - 0.5f, trazo(CANTO, 1));
    }

    private static void arco(Lienzo l, float cx, float cy, float r, float grosor, float desde, float cuanto, int color) {
        Paint p = trazo(color, grosor);
        p.setStrokeCap(Paint.Cap.BUTT);
        l.c.drawArc(new RectF(cx - r, cy - r, cx + r, cy + r), desde, cuanto, false, p);
    }

    /** Un aro en tramos, cada uno tan largo como su peso; "parte" es cuánto va lleno, de corrido. */
    private static void tramos(Lienzo l, float cx, float cy, float r, float grosor, int[] pesos, float parte) { tramos(l, cx, cy, r, grosor, pesos, parte, null); }

    /** Con "e", cada tramo se llena con las series que van en su ejercicio. */
    private static void tramos(Lienzo l, float cx, float cy, float r, float grosor, int[] pesos, float parte, Dia e) {
        int total = 0;
        for (int p : pesos) total += Math.max(0, p);
        if (total == 0) { arco(l, cx, cy, r, grosor, 0, 360, PISTA); return; }
        float corte = pesos.length > 1 ? (float) Math.toDegrees(3.2 / r) : 0, a = -90, van = total * parte;
        for (int i = 0; i < pesos.length; i++) {
            int p = pesos[i];
            if (p <= 0) continue;
            float g = 360f * p / total, lleno = e != null ? (float) e.van(i) / p : Math.max(0, Math.min(1, van / p)), util = g - corte;
            arco(l, cx, cy, r, grosor, a + corte / 2f, util, PISTA);
            if (lleno > 0) arco(l, cx, cy, r, grosor, a + corte / 2f, util * lleno, VERDE);
            van -= p;
            a += g;
        }
    }

    private static void boton(Lienzo l, float cx, float cy, float r, String icono, boolean verde) {
        l.c.drawCircle(cx, cy, r, pincel(verde ? VERDE : NEGRO3));
        icono(l.c, icono, cx + ("play".equals(icono) ? r * 0.04f : 0), cy, r * 1.05f, verde ? NEGRO : CLARO);
    }

    // ══ HOY ═════════════════════════════════════════════════════════════
    /** El aro de la sesión con lo que se toca en el medio. */
    private static void sesion(Lienzo l, Dia e, float cx, float cy, float r, float grosor) {
        boolean nada = e.descansa || e.vacio;
        tramos(l, cx, cy, r, grosor, nada ? new int[]{1} : e.seriesPorEjercicio(), 0, nada ? null : e);
        float dentro = r - grosor / 2f - Math.max(3, r * 0.12f);
        if (e.descansa) icono(l.c, "luna", cx, cy, dentro * 1.15f, SUAVE);
        else if (e.listo) icono(l.c, "tilde", cx, cy, dentro * 1.4f, VERDE);
        else boton(l, cx, cy, dentro, "play", true);
    }

    static void hoy(Lienzo l, Dia e) {
        float w = l.w, h = l.h;
        int fuerte = e.descansa ? SUAVE : CLARO;
        panel(l);
        if (l.uno()) {
            float r = Math.min(w / 2f - 10, (h - 35) / 2f);
            sesion(l, e, w / 2f, 7 + r + 2.5f, r, 5);
            texto(l, e.vacio ? "Abrir" : e.descansa ? "Descanso" : e.titulo, w / 2f, h - 9, 13, fuerte, ANGOSTA, 0, w - 14);
            return;
        }
        if (!l.alto()) {
            float r = Math.min(h / 2f - 11, 33), cx = 9 + r + 3, x = cx + r + (l.media() ? 11 : 15), libre = w - x - (l.media() ? 10 : M);
            sesion(l, e, cx, h / 2f, r, l.media() ? 5 : 6);
            if (!l.media() && (e.sesion || e.listo)) {
                float a = texto(l, e.hechas + "/" + e.series, w - M - 2, h / 2f + 8, 24, e.listo ? VERDE : CLARO, ANGOSTA, 1, 70);
                libre -= a + 12;
            }
            cabeza(l, e.grande(), e.sesion && !e.sigueMeta.isEmpty() ? queEntre(12.5f, libre, e.chico(false), mayuscula(e.sigueMeta)) : e.listo ? "Listo por hoy" : e.chico(libre), x, h / 2f, l.media() ? 22 : 27, fuerte, libre);
            return;
        }
        float R = Math.min(Math.min(w, h) / 2f - 14, 84);
        if (l.media()) { esferaGrande(l, e, w / 2f, h / 2f, R); return; }
        float cx = 14 + R, x = cx + R + 18, libre = w - x - M;
        esferaGrande(l, e, cx, h / 2f, R);
        if (e.vacio) {
            parrafo(l, "Tu rutina de hoy, con sus series y sus kilos, aparece acá.", x, 14, libre, h - 28, 15, 11, SUAVE, TEXTO, -1, 0);
            return;
        }
        java.util.List<Integer> quedan = e.sesion ? e.faltan() : null;
        int total = quedan != null ? quedan.size() : e.descansa ? e.vienen.size() : e.lista == null ? 0 : e.lista.length();
        if (total == 0) return;
        float paso = 27, util = h - 24;
        int n = Math.min(total, Math.max(1, (int) (util / paso)));
        paso = Math.min(36, util / n);
        float y0 = (h - paso * n) / 2f;
        for (int i = 0; i < n; i++) {
            float cy = y0 + paso * (i + 0.5f), b = cy + 4.5f;
            JSONObject o = e.descansa ? e.vienen.get(i) : e.lista.optJSONObject(quedan != null ? quedan.get(i) : i);
            if (o == null) continue;
            if (e.descansa) {
                float a = texto(l, o.optString("titulo"), w - M, b + 0.5f, 16, i == 0 ? CLARO : SUAVE, ANGOSTA, 1, libre * 0.55f);
                texto(l, o.optString("_cuando"), x, b, 13, SUAVE, TEXTO, -1, libre - a - 8);
                continue;
            }
            if (i == n - 1 && total > n) { texto(l, "y " + ((e.sesion ? total : Math.max(total, e.ej)) - n + 1) + " más", x, b, 13, SUAVE, TEXTO, -1, libre); continue; }
            float a = texto(l, o.optString("p", ""), w - M, b + 0.5f, 15.5f, CLARO, ANGOSTA, 1, 64);
            texto(l, o.optString("n", ""), x, b, 13, SUAVE, TEXTO, -1, libre - a - 10);
        }
    }

    /** El aro grande: adentro lo que toca, y el botón apoyado abajo sobre el aro. */
    private static void esferaGrande(Lienzo l, Dia e, float cx, float cy, float R) {
        boolean conBoton = !e.descansa && !e.listo;
        float g = 9, r = R - g / 2f, br = conBoton ? 24 : 0, an = 2 * r - 34;
        boolean nada = e.descansa || e.vacio;
        tramos(l, cx, cy, r, g, nada ? new int[]{1} : e.seriesPorEjercicio(), 0, nada ? null : e);
        float sube = conBoton ? 13 : 2;
        String abajo = e.sesion ? (e.sigueMeta.isEmpty() ? e.hechas + " de " + e.series : mayuscula(e.sigueMeta)) : e.listo ? "Listo por hoy" : e.descansa ? (e.viene.isEmpty() ? "" : e.cuando) : e.vacio ? "y ves tu día" : e.cuantoCorto();
        float alto = parrafo(l, e.grande(), cx, cy - sube - 29, an, 44, conBoton ? 27 : 28, 12.5f, e.descansa ? SUAVE : CLARO, ANGOSTA, 0, 0);
        if (alto == 0) texto(l, e.grande(), cx, cy - sube, 15, CLARO, ANGOSTA, 0, an);
        texto(l, abajo, cx, cy - sube + 25, 12.5f, SUAVE, TEXTO, 0, an - 6);
        if (e.descansa && !e.viene.isEmpty()) texto(l, e.viene, cx, cy - sube + 44, 18, CLARO, ANGOSTA, 0, an - 22);
        if (e.listo) icono(l.c, "tilde", cx, cy + 42, 24, VERDE);
        if (conBoton) {
            // El disco corta el aro: un borde negro lo separa.
            float by = Math.min(cy + r - 5, l.h - br - 5);
            l.c.drawCircle(cx, by, br + 4, pincel(NEGRO));
            boton(l, cx, by, br, "play", true);
        }
    }

    // ══ DESCANSO ════════════════════════════════════════════════════════
    /** Un tiempo: el arco es la parte del más largo; el tuyo, un disco lleno. */
    private static void tiempo(Lienzo l, float cx, float cy, float r, int seg, int tope, boolean principal) {
        if (principal) l.c.drawCircle(cx, cy, r, pincel(VERDE));
        else {
            arco(l, cx, cy, r - 2.5f, 5, 0, 360, NEGRO2);
            arco(l, cx, cy, r - 2.5f, 5, -90, 360f * seg / tope, SUAVE);
        }
        texto(l, min(seg), cx, cy + r * 0.24f, r * 0.68f, principal ? NEGRO : CLARO, ANGOSTA, 0, 2 * r - 14);
    }

    static void descanso(Lienzo l, Tiempos t, Reloj v, boolean quieto) {
        float w = l.w, h = l.h;
        panel(l);
        if (v == null) {
            l.p.dice = "Descanso: tocá un tiempo y arranca el reloj";
            if (l.uno()) {
                int s = t.principal();
                float r = Math.min(w / 2f - 9, (h - 28) / 2f);
                tiempo(l, w / 2f, 8 + r, r, s, s, true);
                texto(l, "Descanso", w / 2f, h - 8, 11, SUAVE, TEXTO, 0, w - 10);
                l.zonas(0, 0, w, h, 1);
                l.zona(0, 0, "descanso:" + s, "Descansar " + min(s));
                return;
            }
            boolean cuadro = l.alto() && l.media();
            int[] ts = t.elegir(l.media() && !l.alto() ? 3 : 4);
            int porFila = cuadro && ts.length > 2 ? 2 : ts.length, filas = (ts.length + porFila - 1) / porFila, tope = 1;
            for (int s : ts) tope = Math.max(tope, s);
            boolean rotulo = l.alto() && !cuadro;
            float mx = 6, baja = rotulo ? 14 : 0, cel = (w - 2 * mx) / porFila, al = (h - 2 * mx) / filas, r = Math.min(Math.min(cel, al) / 2f - 4, 46);
            int[] cols = new int[filas];
            if (rotulo) texto(l, "Descanso", w / 2f, h / 2f + baja - r - 14, 17, CLARO, ANGOSTA, 0, w - 2 * M);
            for (int i = 0; i < ts.length; i++) {
                int f = i / porFila, enEsta = Math.min(porFila, ts.length - f * porFila);
                float an = (w - 2 * mx) / enEsta;
                cols[f] = enEsta;
                tiempo(l, mx + an * (i % porFila + 0.5f), mx + al * (f + 0.5f) + baja, r, ts[i], tope, ts[i] == t.principal());
                l.zona(f, i % porFila, "descanso:" + ts[i], "Descansar " + min(ts[i]));
            }
            l.zonas(mx, mx, w - mx, h - mx, cols);
            return;
        }
        l.p.raiz = "abrir:rutina";
        l.p.dice = v.estado;
        int tinta = v.pausa ? SUAVE : CLARO;
        if (l.uno()) {
            float r = Math.min(w, h) / 2f - 8;
            aro(l, v, w / 2f, h / 2f, r, 5);
            l.reloj(v, w / 2f, h / 2f, r * 0.55f, tinta, true, quieto);
            l.zonas(0, 0, w, h, 1);
            l.zona(0, 0, v.fin ? "d:CERRAR" : v.a1, v.fin ? "Cerrar el descanso" : v.r1);
            return;
        }
        if (l.alto()) {
            // El reloj grande y los dos botones abajo, a los lados.
            boolean ancho = !l.media();
            float R = ancho ? Math.min(h / 2f - 12, 90) : Math.min(w / 2f - 14, (h - 30) / 2f), cx = ancho ? 14 + R : w / 2f, cy = ancho ? h / 2f : 12 + R;
            aro(l, v, cx, cy, R - 4, 8);
            l.reloj(v, cx, cy - (ancho ? 0 : 6), R * 0.55f, tinta, true, quieto);
            if (ancho) {
                float x = cx + R + 18;
                parrafo(l, v.estado, x, 18, w - x - M, h * 0.36f, 24, 13, CLARO, ANGOSTA, -1, 0);
                float by = h - 42, paso = 66;
                boton(l, x + 26, by, 26, v.i1, v.pausa);
                boton(l, x + 26 + paso, by, 26, "cruz", false);
                l.zonas(x - 7, by - 30, x - 7 + 2 * paso, by + 30, 2);
            } else {
                float by = h - 30, br = 24;
                for (int i = 0; i < 2; i++) {
                    float bx = i == 0 ? 32 : w - 32;
                    l.c.drawCircle(bx, by, br + 4, pincel(NEGRO));
                    boton(l, bx, by, br, i == 0 ? v.i1 : "cruz", i == 0 && v.pausa);
                }
                l.zonas(0, h - 60, w, h, 2);
            }
        } else if (l.media()) {
            float r = h / 2f - 9, cx = 9 + r;
            aro(l, v, cx, h / 2f, r - 2.5f, 5);
            l.reloj(v, cx, h / 2f, r * 0.55f, tinta, true, quieto);
            float br = 24, bx = w - 12 - br;
            boton(l, bx, h / 2f, br, v.fin ? "cruz" : v.i1, v.pausa);
            l.zonas(cx + r + 4, 0, w, h, 1);
            l.zona(0, 0, v.fin ? "d:CERRAR" : v.a1, v.fin ? "Cerrar el descanso" : v.r1);
            return;
        } else {
            float r = h / 2f - 8, cx = 10 + r, x = cx + r + 14, br = 24, b2 = w - 12 - br, b1 = b2 - 2 * br - 8;
            aro(l, v, cx, h / 2f, r - 3, 6);
            l.reloj(v, cx, h / 2f, r * 0.55f, tinta, true, quieto);
            if (b1 - br - x > 78) parrafo(l, v.estado, x, 10, b1 - br - x - 8, h - 20, 19, 12, CLARO, ANGOSTA, -1, 0);
            boton(l, b1, h / 2f, br, v.i1, v.pausa);
            boton(l, b2, h / 2f, br, "cruz", false);
            l.zonas(b1 - br - 4, 0, w, h, 2);
        }
        l.zona(0, 0, v.a1, v.r1);
        l.zona(0, 1, "d:CERRAR", "Cerrar el descanso");
    }

    /**
     * El aro del reloj. Corriendo son doce marcas y no un arco: la imagen no se
     * vuelve a dibujar cada segundo, y un arco quieto mentiría. En pausa, sí es
     * lo que falta; terminado, entero.
     */
    private static void aro(Lienzo l, Reloj v, float cx, float cy, float r, float g) {
        if (v.fin) { arco(l, cx, cy, r, g, 0, 360, VERDE); return; }
        if (v.pausa) { arco(l, cx, cy, r, g, 0, 360, PISTA); arco(l, cx, cy, r, g, -90, 360 * v.parte, VERDE); return; }
        float ancho = (float) Math.toDegrees(Math.max(2.6, g * 0.55) / r);
        for (int i = 0; i < 12; i++) arco(l, cx, cy, r, i % 3 == 0 ? g + 2 : g, i * 30 - 90 - ancho / 2f, ancho, VERDE);
    }

    // ══ SUPLEMENTOS ═════════════════════════════════════════════════════
    private static void sup(Lienzo l, Sups.Uno u, float cx, float cy, float r) {
        if (u.lleno()) l.c.drawCircle(cx, cy, r, pincel(VERDE));
        else {
            int[] tomas = new int[entre(u.dosis, 1, 8)];
            java.util.Arrays.fill(tomas, 1);
            float g = Math.max(3.5f, r * 0.14f);
            tramos(l, cx, cy, r - g / 2f, g, tomas, u.parte());
        }
        icono(l.c, u.forma, cx, cy, r * 0.95f, u.lleno() ? NEGRO : CLARO);
    }

    static void suplementos(Lienzo l, Sups s, boolean uno) {
        float w = l.w, h = l.h;
        int n = s.lista.size();
        boolean chico = uno || l.uno();
        panel(l);
        l.p.raiz = "abrir:suplementos";
        l.p.dice = n == 0 ? "Suplementos: cargá los tuyos" : "Suplementos, " + s.hechos + " de " + n;
        if (n == 0 || (chico && s.indice >= n)) {
            if (chico || l.alto()) {
                float r = chico ? Math.min(w / 2f - 9, (h - 28) / 2f) : 30, cy = chico ? 8 + r : h * 0.33f;
                boton(l, w / 2f, cy, r, "mas", true);
                if (chico) texto(l, n == 0 ? "Suplemento" : "Otro", w / 2f, h - 8, 11, SUAVE, TEXTO, 0, w - 8);
                else parrafo(l, "Tus suplementos, a un toque", w / 2f, cy + r + 10, w - 2 * M, h - cy - r - 20, 21, 13, CLARO, ANGOSTA, 0, 0);
            } else {
                float r = h / 2f - 14;
                boton(l, 12 + r, h / 2f, r, "mas", true);
                parrafo(l, "Tus suplementos, a un toque", 12 + 2 * r + 14, 8, w - 2 * r - 26 - M, h - 16, 22, 13, CLARO, ANGOSTA, -1, 0);
            }
            return;
        }
        if (chico) {
            Sups.Uno u = s.lista.get(s.indice);
            uno(l, u, w / 2f, 0, h, w);
            l.zonas(0, 0, w, h, 1);
            l.zona(0, 0, "sup:" + u.id, u.rotulo());
            return;
        }
        if (l.alto() && !l.media()) {
            int k = Math.min(n, entre((int) ((h - 14) / 40), 1, 4));
            float top = 9, al = (h - top - 7) / k, r = Math.min(18, al / 2f - 4), izq = w / 2f, cel = (w - izq - 10) / 7f;
            int[] cols = new int[k];
            for (int i = 0; i < k; i++) {
                Sups.Uno u = s.lista.get(i);
                float cy = top + al * (i + 0.5f);
                sup(l, u, 12 + r, cy, r);
                texto(l, u.nombre, 12 + 2 * r + 9, u.dosis > 1 || (i == k - 1 && n > k) ? cy : cy + 4.6f, 13, CLARO, TEXTO, -1, izq - 2 * r - 25);
                if (i == k - 1 && n > k) texto(l, "y " + (n - k) + " más", 12 + 2 * r + 9, cy + 14, 11, SUAVE, TEXTO, -1, izq - 2 * r - 25);
                else if (u.dosis > 1) texto(l, u.van + " de " + u.dosis, 12 + 2 * r + 9, cy + 14, 11, SUAVE, TEXTO, -1, izq - 2 * r - 25);
                for (int j = 0; j < 7; j++) {
                    float cx = izq + cel * (j + 0.5f), rr = Math.min(cel / 2f - 2.5f, 9);
                    boolean hoy = j == 6;
                    if (u.siete[j] >= 1) l.c.drawCircle(cx, cy, rr, pincel(hoy ? VERDE : VERDE_HONDO));
                    else {
                        arco(l, cx, cy, rr - 1.2f, 2.4f, 0, 360, PISTA);
                        if (u.siete[j] > 0) arco(l, cx, cy, rr - 1.2f, 2.4f, -90, 360 * u.siete[j], VERDE);
                    }
                    if (i == 0) texto(l, s.letras[j], cx, cy + 4, 11, hoy && u.siete[j] >= 1 ? NEGRO : hoy ? CLARO : SUAVE, TEXTO, 0, cel);
                }
                cols[i] = 2;
                l.zona(i, 0, "sup:" + u.id, u.rotulo());
                l.zona(i, 1, "abrir:suplementos", "Ver los suplementos");
            }
            l.zonas(0, top, w, h - 7, cols);
            return;
        }
        int porFila = l.alto() ? 2 : entre((int) ((w - 8) / 51), 2, 5), filas = l.alto() ? entre((n + 1) / 2, 1, h > 230 ? 3 : 2) : 1;
        int lugares = porFila * filas, k = Math.min(n, lugares);
        if (filas == 1) porFila = k;
        int[] cols = new int[filas];
        float mx = 5, al = (h - (filas > 1 ? 8 : 0)) / filas, y0 = filas > 1 ? 4 : 0;
        for (int i = 0; i < k; i++) {
            int f = i / porFila, enEsta = Math.min(porFila, k - f * porFila), c = i % porFila;
            float an = (w - 2 * mx) / enEsta, cx = mx + an * (c + 0.5f);
            cols[f] = enEsta;
            if (n > lugares && i == k - 1) {
                texto(l, "+" + (n - k + 1), cx, y0 + al * (f + 0.5f) + 8, 22, SUAVE, ANGOSTA, 0, an - 8);
                l.zona(f, c, "abrir:suplementos", "Ver los demás");
                continue;
            }
            Sups.Uno u = s.lista.get(i);
            uno(l, u, cx, y0 + al * f, al, an);
            l.zona(f, c, "sup:" + u.id, u.rotulo());
        }
        l.zonas(mx, y0, w - mx, h - y0, cols);
    }

    private static void uno(Lienzo l, Sups.Uno u, float cx, float y, float al, float an) {
        float r = Math.min(Math.min(an / 2f - 6, (al - 28) / 2f), 30), junto = 2 * r + 15, y0 = y + (al - junto) / 2f;
        sup(l, u, cx, y0 + r, r);
        texto(l, u.nombre, cx, y0 + 2 * r + 14, 11, u.lleno() ? CLARO : SUAVE, TEXTO, 0, an - 6);
    }

    // ══ LA SEMANA ═══════════════════════════════════════════════════════
    /** Un tramo por día desde el lunes: lleno si fuiste, con un punto verde si toca, y el de hoy marcado por fuera. */
    private static void semanaAro(Lienzo l, Semana s, float cx, float cy, float R, float g, boolean letras) {
        float r = R - g / 2f, corte = (float) Math.toDegrees(3.6 / r), paso = 360 / 7f;
        for (int i = 0; i < 7; i++) {
            float a = -90 + i * paso + corte / 2f, u = paso - corte;
            boolean hecho = s.series[i] > 0, hoy = i == s.hoy;
            arco(l, cx, cy, r, g, a, u, hecho ? VERDE : hoy ? 0xFF4A4E5F : PISTA);
            double med = Math.toRadians(a + u / 2f);
            float px = cx + (float) Math.cos(med) * r, py = cy + (float) Math.sin(med) * r;
            if (letras) texto(l, "LMMJVSD".substring(i, i + 1), px, py + 4, 11.5f, hecho ? NEGRO : hoy || s.planeado[i] ? CLARO : SUAVE, TEXTO, 0, 20);
            else if (!hecho && s.planeado[i]) l.c.drawCircle(px, py, Math.min(2, g * 0.3f), pincel(CLARO));
            if (letras && !hecho && s.planeado[i]) {
                float ri = r - g / 2f - 4.5f;
                l.c.drawCircle(cx + (float) Math.cos(med) * ri, cy + (float) Math.sin(med) * ri, 2, pincel(VERDE));
            }
        }
    }

    /** Récord, Racha y Volumen, los widgets de antes: el dato que eligió esa persona. */
    private static void foco(Lienzo l, Semana s) {
        float w = l.w, h = l.h;
        
        String[] f = s.delFoco();
        if (l.uno() && "record".equals(s.foco) && !s.record.isEmpty()) f[0] = s.recordEn(18, w - 14);
        boolean arriba = "volumen".equals(s.foco) && l.alto(), copa = "record".equals(s.foco) && !s.record.isEmpty();
        float cy = arriba ? 36 : h / 2f, an = Math.min(w - 2 * (l.uno() ? 7 : M), 400);
        if (copa) icono(l.c, "copa", w / 2f, cy - (l.uno() ? 22 : 24), l.uno() ? 16 : 19, ORO);
        float baja = copa ? 8 : 0;
        texto(l, f[0], w / 2f, cy + 5 + baja, l.uno() ? 26 : 28, CLARO, ANGOSTA, 0, an);
        texto(l, queEntre(12, an, f[1], f[1].replace(" esta semana", "")), w / 2f, cy + 22 + baja, 12, SUAVE, TEXTO, 0, an);
            if (s.columnas != null && "volumen".equals(s.foco) && l.alto()) {
                float paso = (w - 2 * M + 5) / s.columnas.length, base = h - 16;
                for (int i = 0; i < s.columnas.length; i++) {
                    float a = Math.max(5, (h - 92) * s.columnas[i]), x = M + i * paso;
                    l.c.drawRoundRect(new RectF(x, base - a, x + paso - 5, base), 3, 3, pincel(i == s.columnas.length - 1 ? VERDE : PISTA));
                }
            }
    }

    static void semana(Lienzo l, Semana s) {
        float w = l.w, h = l.h;
        panel(l);
        l.p.raiz = "abrir:progreso";
        l.p.dice = s.dice();
        if (s.delFoco() != null && (l.media() || !l.alto())) { foco(l, s); return; }
        int cuenta = s.cumplida() ? VERDE : CLARO;
        if (l.uno()) {
            float R = Math.min(w / 2f - 8, (h - 30) / 2f);
            semanaAro(l, s, w / 2f, 7 + R, R, 6, false);
            texto(l, s.cuenta(), w / 2f, 7 + R + 6.5f, 18, cuenta, ANGOSTA, 0, 2 * R - 16);
            texto(l, "Semana", w / 2f, h - 8, 11, SUAVE, TEXTO, 0, w - 10);
            return;
        }
        if (!l.alto()) {
            float R = Math.min(h / 2f - 8, 42), cx = 10 + R, x = cx + R + 14, libre = w - x - M;
            semanaAro(l, s, cx, h / 2f, R, 8, false);
            texto(l, s.cuenta(), cx, h / 2f + 8, 23, cuenta, ANGOSTA, 0, 2 * R - 22);
            boolean seguidas = s.racha >= 2;
            if (l.media()) {
                texto(l, seguidas ? s.racha + (s.racha == 1 ? " semana" : " semanas") : "Semana", x, h / 2f + 1, 19, CLARO, ANGOSTA, -1, libre + 4);
                texto(l, seguidas ? "seguidas" : s.cumplida() ? "cumplida" : "en curso", x, h / 2f + 18, 12.5f, SUAVE, TEXTO, -1, libre + 4);
                return;
            }
            if (!s.volumen.isEmpty()) {
                float a = Math.max(ancho(s.volumen, 21, ANGOSTA), ancho(s.unidad + " esta semana", 11.5f, TEXTO));
                texto(l, s.volumen, w - M, h / 2f + 2, 21, CLARO, ANGOSTA, 1, libre * 0.42f);
                texto(l, queEntre(11.5f, libre * 0.42f, s.unidad + " esta semana", s.unidad), w - M, h / 2f + 19, 11.5f, SUAVE, TEXTO, 1, libre * 0.42f);
                libre -= Math.min(a, libre * 0.42f) + 12;
            }
            texto(l, seguidas ? s.racha + " semanas" : s.cumplida() ? "Cumplida" : "Semana", x, h / 2f + 2, 24, CLARO, ANGOSTA, -1, libre);
            texto(l, seguidas ? "seguidas" : s.cumplida() ? "esta semana" : "en curso", x, h / 2f + 19, 12.5f, SUAVE, TEXTO, -1, libre);
            return;
        }
        float R = Math.min(Math.min(w, h) / 2f - 11, 92), cx = l.media() ? w / 2f : 12 + R, g = Math.min(22, R * 0.27f);
        semanaAro(l, s, cx, h / 2f, R, g, true);
        texto(l, s.cuenta(), cx, h / 2f + 8, R * 0.52f, cuenta, ANGOSTA, 0, 2 * (R - g) - 18);
        texto(l, s.racha >= 2 ? "racha " + s.racha : "días", cx, h / 2f + 25, 12, SUAVE, TEXTO, 0, 2 * (R - g) - 22);
        if (l.media()) return;
        float x = cx + R + 18, libre = w - x - M, fila = (h - 24) / 2f, y = 12;
        // Arriba el volumen, abajo el último récord.
        if (s.columnas != null) {
            float col = 5, tot = libre - 71 < ancho(s.volumen, 18, ANGOSTA) ? -8 : s.columnas.length * (col + 3) - 3, base = y + fila / 2f + 17;
            texto(l, s.volumen, x, y + fila / 2f + 1, 24, CLARO, ANGOSTA, -1, libre - tot - 10);
            texto(l, queEntre(12, libre - tot - 8, s.unidad + " esta semana", s.unidad), x, base, 12, SUAVE, TEXTO, -1, libre - tot - 8);
            if (tot > 0) for (int i = 0; i < s.columnas.length; i++) {
                float a = Math.max(5, 36 * s.columnas[i]), xx = w - M - tot + i * (col + 3);
                l.c.drawRoundRect(new RectF(xx, base - a, xx + col, base), 2.5f, 2.5f, pincel(i == s.columnas.length - 1 ? VERDE : PISTA));
            }
        } else parrafo(l, "Tus kilos de la semana van acá", x, y, libre, fila, 14, 11, SUAVE, TEXTO, -1, 0);
        l.c.drawLine(x, h / 2f, w - M, h / 2f, trazo(NEGRO2, 1.5f));
        y = h / 2f + 2;
        if (s.record.isEmpty()) parrafo(l, "Tu próximo récord va acá", x, y, libre, fila, 14, 11, SUAVE, TEXTO, -1, 0);
        else {
            boolean angosto = ancho(s.record, 18, ANGOSTA) > libre - 25;
            float cy = y + fila / 2f;
            icono(l.c, "copa", x + 9, angosto ? cy - 22 : cy - 7, 19, ORO);
            texto(l, angosto ? s.recordEn(16, libre) : s.record, x + (angosto ? 0 : 25), angosto ? cy + 5 : cy, 21, CLARO, ANGOSTA, -1, libre - (angosto ? 0 : 25));
            texto(l, s.recordEj, x, cy + (angosto ? 21 : 17), 12, SUAVE, TEXTO, -1, libre);
        }
    }

    // ══ KETTLE ══════════════════════════════════════════════════════════
    /** Kettle asomado al ojo de buey. */
    private static void ojo(Lienzo l, float cx, float cy, float r, int cara) {
        l.c.drawCircle(cx, cy, r, pincel(NEGRO2));
        Path q = new Path();
        q.addCircle(cx, cy, r, Path.Direction.CW);
        l.c.save();
        l.c.clipPath(q);
        WidgetDibujo.kettle(l.c, cx, cy + r * 0.2f, r * 1.72f, cara);
        l.c.restore();
        arco(l, cx, cy, r - 1.5f, 3, 0, 360, PISTA);
    }

    static void kettle(Lienzo l, Dicho k) {
        float w = l.w, h = l.h;
        panel(l);
        if (l.uno()) { ojo(l, w / 2f, h / 2f, Math.min(w, h) / 2f - 7, k.cara); return; }
        if (l.alto() && l.media()) {
            float r = Math.min(h * 0.23f, 52), cy = 11 + r, y = cy + r + 7;
            ojo(l, w / 2f, cy, r, k.cara);
            if (parrafo(l, k.texto, w / 2f, y, w - 24, h - y - 11, 16, 12, CLARO, TEXTO, 0, 0) == 0) parrafo(l, k.corto, w / 2f, y, w - 24, h - y - 11, 22, 13, CLARO, ANGOSTA, 0, 0);
            return;
        }
        float r = Math.min(h / 2f - (l.alto() ? 16 : 9), l.media() ? 29 : 62), cx = (l.alto() ? 14 : 10) + r, x = cx + r + (l.media() ? 10 : 15), libre = w - x - 12;
        ojo(l, cx, h / 2f, r, k.cara);
        if (l.media() || parrafo(l, k.texto, x, 10, libre, h - 20, l.alto() ? 20 : 16, 12, CLARO, TEXTO, -1, 0) == 0)
            parrafo(l, k.corto, x, 8, libre, h - 16, 20, 12, CLARO, ANGOSTA, -1, 0);
    }
}

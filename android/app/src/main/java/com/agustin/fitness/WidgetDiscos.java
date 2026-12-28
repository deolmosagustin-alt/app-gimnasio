package com.agustin.fitness;

import static com.agustin.fitness.WidgetDibujo.*;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Path;
import android.graphics.RectF;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * EL ESTILO DISCOS (22/12/2026). La mancuerna del ícono son barras redondeadas
 * separadas por un corte: acá el widget entero está cortado igual, en piezas
 * negras con el fondo de pantalla entre medio. Cada pieza es una cosa sola (un
 * dato o un botón), y la verde es la que se toca o la que ya hiciste.
 * Hacia afuera, el radio del teléfono; en los cortes, uno chico.
 */
final class WidgetDiscos {
    private WidgetDiscos() {}

    private static final float CORTE = 4, CHICO = 8, M = 14;

    /** Una pieza. Las esquinas que dan al borde del widget llevan el radio del teléfono. */
    private static Path forma(Lienzo l, float x0, float y0, float x1, float y1) {
        boolean iz = x0 < 0.5f, de = x1 > l.w - 0.5f, ar = y0 < 0.5f, ab = y1 > l.h - 0.5f;
        float tope = Math.min(x1 - x0, y1 - y0) / 2f, g = Math.min(l.r, tope), k = Math.min(CHICO, tope);
        float a = iz && ar ? g : k, b = de && ar ? g : k, c = de && ab ? g : k, d = iz && ab ? g : k;
        Path q = new Path();
        q.addRoundRect(new RectF(x0, y0, x1, y1), new float[]{a, a, b, b, c, c, d, d}, Path.Direction.CW);
        return q;
    }

    private static Path pieza(Lienzo l, float x0, float y0, float x1, float y1, int color) {
        Path q = forma(l, x0, y0, x1, y1);
        l.c.drawPath(q, pincel(l.placa(color)));
        // El canto: sobre un fondo de pantalla negro, la pieza se sigue viendo.
        if (color != VERDE) {
            l.c.save();
            l.c.clipPath(q);
            l.c.drawPath(q, trazo(CANTO, 2));
            l.c.restore();
        }
        return q;
    }

    private static void botonIcono(Lienzo l, float x0, float y0, float x1, float y1, String icono, float tam, boolean verde) {
        pieza(l, x0, y0, x1, y1, verde ? VERDE : NEGRO);
        icono(l.c, icono, (x0 + x1) / 2f, (y0 + y1) / 2f, tam, verde ? NEGRO : CLARO);
    }

    /** Un ejercicio por barra, alta según sus series; en verde lo que ya hiciste. */
    private static float barras(Lienzo l, Dia e, float xDer, float base, float alto, float an) {
        int[] s = e.seriesPorEjercicio();
        if (s.length == 0) return 0;
        int max = 1;
        for (int x : s) max = Math.max(max, x);
        float paso = an + 3, total = s.length * paso - 3, x = xDer - total;
        for (int i = 0; i < s.length; i++) {
            int v = s[i];
            float a = Math.max(an, alto * v / max), lleno = v <= 0 ? 0 : (float) e.van(i) / v;
            RectF rr = new RectF(x, base - a, x + an, base);
            l.c.drawRoundRect(rr, 2.5f, 2.5f, pincel(l.placa(NEGRO3)));
            if (lleno > 0) {
                l.c.save();
                l.c.clipRect(x, base - a * lleno, x + an, base);
                l.c.drawRoundRect(rr, 2.5f, 2.5f, pincel(VERDE));
                l.c.restore();
            }
            x += paso;
        }
        return total;
    }

    // ══ HOY ═════════════════════════════════════════════════════════════
    static void hoy(Lienzo l, Dia e) {
        float w = l.w, h = l.h;
        int fuerte = e.descansa ? SUAVE : CLARO;
        if (l.uno()) {
            float corte = h - Math.max(36, h * 0.48f);
            pieza(l, 0, 0, w, corte - CORTE, NEGRO);
            String que = e.vacio ? "Hoy" : e.descansa ? "Descanso" : e.titulo;
            float tapa = corte - CORTE;
            if (ancho(que, 13, ANGOSTA) <= w - 14) texto(l, que, w / 2f, tapa / 2f + 6, 17, fuerte, ANGOSTA, 0, w - 14);
            else if (parrafo(l, que, w / 2f, 4, w - 12, tapa - 8, 14, 12, fuerte, ANGOSTA, 0, 0) == 0) texto(l, que.split(",")[0], w / 2f, tapa / 2f + 6, 17, fuerte, ANGOSTA, 0, w - 14);
            if (e.descansa) {
                pieza(l, 0, corte, w, h, NEGRO);
                texto(l, e.viene, w / 2f, (corte + h) / 2f + 5, 14, CLARO, ANGOSTA, 0, w - 14);
            } else if (e.listo) {
                pieza(l, 0, corte, w, h, NEGRO);
                icono(l.c, "tilde", w / 2f, (corte + h) / 2f, 22, VERDE);
            } else botonIcono(l, 0, corte, w, h, "play", 20, true);
            return;
        }
        if (!l.alto()) {
            float an = l.media() ? 50 : e.descansa ? w * 0.34f : Math.min(h, 84), x1 = w - an - CORTE, libre = x1 - M - 10;
            pieza(l, 0, 0, x1, h, NEGRO);
            String titulo = e.grande();
            // Las barras ceden el lugar si el título no entra.
            boolean sinBarras = l.media() || e.descansa || e.vacio || e.lista == null || w < 300 || ancho(titulo, 22, ANGOSTA) + e.lista.length() * 10 + 12 > libre;
            float b = sinBarras ? 0 : barras(l, e, x1 - M, h / 2f + 17, 34, 7);
            if (b > 0) libre -= b + 12;
            cabeza(l, titulo, e.descansa && !l.media() ? "Hoy, " + e.dia : e.chico(libre), M, h / 2f, l.media() ? 23 : 29, fuerte, libre);
            if (e.descansa && !l.media()) {
                pieza(l, w - an, 0, w, h, NEGRO);
                texto(l, e.viene, w - an + M, h / 2f + 4, 20, CLARO, ANGOSTA, -1, an - 2 * M);
                texto(l, e.cuando, w - an + M, h / 2f + 23, 12.5f, SUAVE, TEXTO, -1, an - 2 * M);
            } else if (e.descansa) {
                pieza(l, w - an, 0, w, h, NEGRO);
                icono(l.c, "luna", w - an / 2f, h / 2f, 24, SUAVE);
            } else if (e.listo) {
                pieza(l, w - an, 0, w, h, NEGRO);
                icono(l.c, "tilde", w - an / 2f, h / 2f, 26, VERDE);
            } else {
                boolean cuenta = e.sesion && !l.media();
                pieza(l, w - an, 0, w, h, VERDE);
                icono(l.c, "play", w - an / 2f + 1, h / 2f - (cuenta ? 9 : 0), cuenta ? 24 : 28, NEGRO);
                if (cuenta) texto(l, e.hechas + "/" + e.series, w - an / 2f, h / 2f + 21, 15, NEGRO, ANGOSTA, 0, an - 10);
            }
            return;
        }
        if (l.media()) {
            // Un cuadrado: arriba el día, abajo el botón de lado a lado.
            float bh = e.descansa ? 58 : 48, corte = h - bh;
            pieza(l, 0, 0, w, corte - CORTE, NEGRO);
            texto(l, e.sesion ? "Sigue" : e.vacio ? "Modus Fit" : "Hoy, " + e.dia, M, M + 10, 12.5f, SUAVE, TEXTO, -1, w - 2 * M);
            float alto = parrafo(l, e.grande(), M, M + 19, w - 2 * M, e.sesion || e.vacio ? 46 : 36, 32, 16, fuerte, ANGOSTA, -1, -1);
            if (e.sesion && !e.sigueEj.isEmpty()) {
                texto(l, e.sigueSerie, M, corte - CORTE - 27, 12.5f, SUAVE, TEXTO, -1, w - 2 * M);
                texto(l, mayuscula(e.sigueMeta), M, corte - CORTE - 11, 12.5f, CLARO, TEXTO, -1, w - 2 * M);
            } else if (!e.descansa && !e.vacio) {
                float b = barras(l, e, w - M, corte - CORTE - 12, Math.min(34, corte - CORTE - M - 28 - alto), 7);
                texto(l, e.listo ? e.cuantas() : e.cuantoCorto(), M, corte - CORTE - 13, 12.5f, SUAVE, TEXTO, -1, w - 2 * M - b - 6);
            } else if (e.vacio) texto(l, "para ver tu día", M, corte - CORTE - 13, 12.5f, SUAVE, TEXTO, -1, w - 2 * M);
            if (e.descansa) {
                pieza(l, 0, corte, w, h, NEGRO);
                texto(l, e.cuando, M, corte + 21, 12.5f, SUAVE, TEXTO, -1, w - 2 * M);
                texto(l, e.viene.isEmpty() ? "Sin días cargados" : e.viene, M, corte + 43, 20, CLARO, ANGOSTA, -1, w - 2 * M);
            } else botonAncho(l, 0, corte, w, h, e);
            return;
        }
        // Cuatro por dos: la cabeza, y cada ejercicio en su pieza.
        float ch = 58, an = 78;
        boolean conBoton = !e.descansa;
        float x1 = conBoton ? w - an - CORTE : w;
        pieza(l, 0, 0, x1, ch, NEGRO);
        float b = (e.sesion || e.listo) && (e.lista == null || ancho(e.grande(), 19, ANGOSTA) + e.lista.length() * 9 + 10 <= x1 - 2 * M) ? barras(l, e, x1 - M, 43, 28, 6) + 10 : 0;
        // Entrenando manda la serie que sigue; abajo quedan los que faltan.
        texto(l, e.grande(), M, 31, 25, fuerte, ANGOSTA, -1, x1 - 2 * M - b);
        texto(l, e.descansa ? "Hoy, " + e.dia : e.chico(x1 - 2 * M - b), M, 48, 12.5f, SUAVE, TEXTO, -1, x1 - 2 * M - b);
        if (conBoton) {
            if (e.listo) { pieza(l, w - an, 0, w, ch, NEGRO); icono(l.c, "tilde", w - an / 2f, ch / 2f, 26, VERDE); }
            else if (e.sesion) {
                pieza(l, w - an, 0, w, ch, VERDE);
                icono(l.c, "play", w - an / 2f + 1, 20, 20, NEGRO);
                texto(l, e.hechas + "/" + e.series, w - an / 2f, 47, 15, NEGRO, ANGOSTA, 0, an - 10);
            } else botonIcono(l, w - an, 0, w, ch, "play", 26, true);
        }
        float y0 = ch + CORTE, libre = h - y0;
        if (e.vacio) {
            pieza(l, 0, y0, w, h, NEGRO);
            parrafo(l, "Tu rutina de hoy, con sus series y sus kilos, aparece acá.", M, y0 + 12, w - 2 * M, libre - 24, 15, 11, SUAVE, TEXTO, -1, 0);
            return;
        }
        java.util.List<Integer> quedan = e.sesion ? e.faltan() : null;
        int total = quedan != null ? quedan.size() : e.descansa ? e.vienen.size() : e.lista == null ? 0 : e.lista.length();
        if (total == 0) {
            pieza(l, 0, y0, w, h, NEGRO);
            texto(l, e.sesion ? "Es lo último de hoy." : e.descansa ? "Sin días cargados en tu semana." : "Este día no tiene ejercicios.", M, y0 + libre / 2f + 5, 14, SUAVE, TEXTO, -1, w - 2 * M);
            return;
        }
        int caben = Math.max(1, (int) ((libre + 3) / 29)), n = Math.min(total, caben);
        float fh = (libre - 3 * (n - 1)) / n;
        for (int i = 0; i < n; i++) {
            float y = y0 + i * (fh + 3), cy = y + fh / 2f + 4.6f;
            pieza(l, 0, y, w, y + fh, NEGRO);
            int cual = quedan != null ? quedan.get(i) : i;
            JSONObject x = e.descansa ? e.vienen.get(i) : e.lista.optJSONObject(cual);
            if (x == null) continue;
            if (e.descansa) {
                texto(l, x.optString("_cuando"), M, cy, 13, SUAVE, TEXTO, -1, 90);
                texto(l, x.optString("titulo"), w - M, cy + 0.5f, 16, i == 0 ? CLARO : SUAVE, ANGOSTA, 1, w - 2 * M - 100);
                continue;
            }
            if (i == n - 1 && total > n) { texto(l, "y " + ((e.sesion ? total : Math.max(total, e.ej)) - n + 1) + " más", M, cy, 13, SUAVE, TEXTO, -1, w - 2 * M); continue; }
            int van = e.van(cual);
            float xr = w - M, ap = texto(l, x.optString("p", ""), xr, cy + 0.5f, 15.5f, CLARO, ANGOSTA, 1, 80);
            xr -= Math.max(ap, 52) + 12;
            int ss = entre(x.optInt("s", 0), 0, 8);
            for (int k = 0; k < ss; k++) l.c.drawRoundRect(new RectF(xr - (ss - k) * 6.5f, y + fh / 2f - 5.5f, xr - (ss - k) * 6.5f + 4, y + fh / 2f + 5.5f), 1.5f, 1.5f, pincel(k < van ? VERDE : l.placa(NEGRO3)));
            xr -= ss * 6.5f + 10;
            texto(l, x.optString("n", ""), M, cy, 13, CLARO, TEXTO, -1, xr - M);
        }
    }

    private static void botonAncho(Lienzo l, float x0, float y0, float x1, float y1, Dia e) {
        pieza(l, x0, y0, x1, y1, e.listo ? NEGRO : VERDE);
        int tinta = e.listo ? VERDE : NEGRO;
        float an = ancho(e.boton(), 18, ANGOSTA) + 24, x = (x0 + x1 - an) / 2f, cy = (y0 + y1) / 2f;
        icono(l.c, e.icono(), x + 8, cy, 18, tinta);
        texto(l, e.boton(), x + 24, cy + 6.3f, 18, e.listo ? CLARO : NEGRO, ANGOSTA, -1, x1 - x);
    }

    // ══ DESCANSO ════════════════════════════════════════════════════════
    static void descanso(Lienzo l, Tiempos t, Reloj v, boolean quieto) {
        float w = l.w, h = l.h;
        if (v == null) {
            l.p.dice = "Descanso: tocá un tiempo y arranca el reloj";
            if (l.uno()) {
                int s = t.principal();
                pieza(l, 0, 0, w, h, NEGRO);
                texto(l, min(s), w / 2f, h / 2f + 3, 27, VERDE, ANGOSTA, 0, w - 12);
                texto(l, "Descanso", w / 2f, h / 2f + 20, 11, SUAVE, TEXTO, 0, w - 10);
                l.zonas(0, 0, w, h, 1);
                l.zona(0, 0, "descanso:" + s, "Descansar " + min(s));
                return;
            }
            int k = l.media() ? (l.alto() ? 4 : 3) : 4;
            int[] ts = t.elegir(k);
            if (l.alto() && l.media()) {
                int porFila = ts.length > 2 ? 2 : ts.length, filas = (ts.length + porFila - 1) / porFila;
                int[] cols = new int[filas];
                for (int i = 0; i < ts.length; i++) {
                    int f = i / porFila, enEsta = Math.min(porFila, ts.length - f * porFila);
                    cols[f] = enEsta;
                    float an = (w - CORTE * (enEsta - 1)) / enEsta, al = (h - CORTE * (filas - 1)) / filas, x = (i % porFila) * (an + CORTE), y = f * (al + CORTE);
                    tiempo(l, x, y, x + an, y + al, ts[i], ts[i] == t.principal(), 27);
                    l.zona(f, i % porFila, "descanso:" + ts[i], "Descansar " + min(ts[i]));
                }
                l.zonas(0, 0, w, h, cols);
                return;
            }
            // Una pieza por tiempo, cada una más alta: los discos de una mancuerna.
            float an = (w - CORTE * (ts.length - 1)) / ts.length;
            for (int i = 0; i < ts.length; i++) {
                float al = h * (ts.length == 1 ? 1 : 0.61f + 0.39f * i / (ts.length - 1)), x = i * (an + CORTE);
                tiempo(l, x, (h - al) / 2f, x + an, (h + al) / 2f, ts[i], ts[i] == t.principal(), l.media() ? 19 : l.alto() ? 30 : 24);
                l.zona(0, i, "descanso:" + ts[i], "Descansar " + min(ts[i]));
            }
            l.zonas(0, 0, w, h, ts.length);
            return;
        }
        l.p.raiz = "abrir:rutina";
        l.p.dice = v.estado;
        int placa = v.fin ? VERDE : NEGRO, tinta = v.fin ? NEGRO : v.pausa ? SUAVE : CLARO, chica = v.fin ? NEGRO : SUAVE;
        if (l.uno()) {
            pieza(l, 0, 0, w, h, placa);
            l.reloj(v, w / 2f, h / 2f - 5, Math.min(25, w * 0.32f), tinta, true, quieto);
            texto(l, v.fin ? "Seguí" : v.pausa ? "En pausa" : "Pausar", w / 2f, h / 2f + 22, 11, chica, TEXTO, 0, w - 10);
            l.zonas(0, 0, w, h, 1);
            l.zona(0, 0, v.fin ? "d:CERRAR" : v.a1, v.fin ? "Cerrar el descanso" : v.r1);
            return;
        }
        if (l.alto()) {
            float corte = h - 54, mitad = (w - CORTE) / 2f;
            pieza(l, 0, 0, w, corte - CORTE, placa);
            float tam = Math.min(w * 0.33f, (corte - 40) * 0.72f);
            l.reloj(v, w / 2f, (corte - CORTE) / 2f - 7, Math.min(tam, 76), tinta, true, quieto);
            texto(l, v.estado, w / 2f, corte - CORTE - 14, 12.5f, chica, TEXTO, 0, w - 2 * M);
            botonIcono(l, 0, corte, mitad, h, v.i1, 22, v.pausa);
            botonIcono(l, mitad + CORTE, corte, w, h, "cruz", 20, false);
            l.zonas(0, corte, w, h, 2);
        } else {
            float bot = l.media() ? 46 : 62, x1 = w - (l.media() ? bot + CORTE : 2 * bot + 2 * CORTE);
            pieza(l, 0, 0, x1, h, placa);
            l.reloj(v, l.media() ? x1 / 2f : M, h / 2f - 8, l.media() ? 27 : 36, tinta, l.media(), quieto);
            texto(l, l.media() && !v.fin && !v.pausa ? "Descanso" : v.estado, l.media() ? x1 / 2f : M, h / 2f + 26, 12.5f, chica, TEXTO, l.media() ? 0 : -1, x1 - (l.media() ? 12 : 2 * M));
            if (l.media()) {
                botonIcono(l, w - bot, 0, w, h, v.fin ? "cruz" : v.i1, 22, v.pausa);
                l.zonas(w - bot, 0, w, h, 1);
                l.zona(0, 0, v.fin ? "d:CERRAR" : v.a1, v.fin ? "Cerrar el descanso" : v.r1);
                return;
            }
            botonIcono(l, w - 2 * bot - CORTE, 0, w - bot - CORTE, h, v.i1, 24, v.pausa);
            botonIcono(l, w - bot, 0, w, h, "cruz", 21, false);
            l.zonas(w - 2 * bot - CORTE, 0, w, h, 2);
        }
        l.zona(0, 0, v.a1, v.r1);
        l.zona(0, 1, "d:CERRAR", "Cerrar el descanso");
    }

    private static void tiempo(Lienzo l, float x0, float y0, float x1, float y1, int seg, boolean principal, float tam) {
        pieza(l, x0, y0, x1, y1, principal ? VERDE : NEGRO);
        float cx = (x0 + x1) / 2f, cy = (y0 + y1) / 2f;
        boolean rotulo = principal && y1 - y0 > 58 && x1 - x0 > 60;
        texto(l, min(seg), cx, cy + tam * 0.36f - (rotulo ? 7 : 0), tam, principal ? NEGRO : CLARO, ANGOSTA, 0, x1 - x0 - 8);
        if (rotulo) texto(l, "Descanso", cx, cy + tam * 0.36f + 9, 11, NEGRO, TEXTO, 0, x1 - x0 - 8);
    }

    // ══ SUPLEMENTOS ═════════════════════════════════════════════════════
    /** El disco de un suplemento: gris sin tomar, verde tomado, a medias si faltan dosis. */
    private static void disco(Lienzo l, Sups.Uno u, float cx, float cy, float an, float al) {
        RectF rr = new RectF(cx - an / 2f, cy - al / 2f, cx + an / 2f, cy + al / 2f);
        float r = Math.min(9, al / 3f);
        l.c.drawRoundRect(rr, r, r, pincel(l.placa(NEGRO3)));
        if (u.van > 0) {
            l.c.save();
            l.c.clipRect(rr.left, rr.bottom - al * u.parte(), rr.right, rr.bottom);
            l.c.drawRoundRect(rr, r, r, pincel(VERDE));
            l.c.restore();
        }
        icono(l.c, u.forma, cx, cy, al * 0.72f, u.lleno() ? NEGRO : CLARO);
    }

    private static void suelto(Lienzo l, Sups.Uno u, float x0, float y0, float x1, float y1) {
        pieza(l, x0, y0, x1, y1, NEGRO);
        float an = x1 - x0, al = y1 - y0, ph = Math.max(26, Math.min(44, al - 38)), cy = y0 + (al - 19) / 2f;
        disco(l, u, (x0 + x1) / 2f, cy, Math.min(an - 14, ph * 1.25f), ph);
        texto(l, u.dosis > 1 && !u.lleno() ? queEntre(11, an - 6, u.nombre + " " + u.van + "/" + u.dosis, u.nombre) : u.nombre, (x0 + x1) / 2f, cy + ph / 2f + 15, 11, u.lleno() ? CLARO : SUAVE, TEXTO, 0, an - 6);
    }

    static void suplementos(Lienzo l, Sups s, boolean uno) {
        float w = l.w, h = l.h;
        int n = s.lista.size();
        boolean chico = uno || l.uno();
        l.p.raiz = "abrir:suplementos";
        l.p.dice = n == 0 ? "Suplementos: cargá los tuyos" : "Suplementos, " + s.hechos + " de " + n;
        if (n == 0 || (chico && s.indice >= n)) {
            if (chico) {
                pieza(l, 0, 0, w, h, NEGRO);
                icono(l.c, "mas", w / 2f, h / 2f - 8, 24, VERDE);
                texto(l, n == 0 ? "Suplemento" : "Otro", w / 2f, h / 2f + 20, 11, SUAVE, TEXTO, 0, w - 8);
            } else if (l.alto()) {
                pieza(l, 0, 0, w, h - 52, NEGRO);
                icono(l.c, "scoop", M + 14, M + 16, 30, l.placa(NEGRO3));
                parrafo(l, "Tus suplementos, a un toque", M, M + 34, w - 2 * M, h - 52 - M - 46, 22, 14, CLARO, ANGOSTA, -1, 0);
                botonIcono(l, 0, h - 48, w, h, "mas", 22, true);
            } else {
                float an = l.media() ? 50 : 78;
                pieza(l, 0, 0, w - an - CORTE, h, NEGRO);
                parrafo(l, "Tus suplementos, a un toque", M, 8, w - an - CORTE - 2 * M, h - 16, 22, 13, CLARO, ANGOSTA, -1, 0);
                botonIcono(l, w - an, 0, w, h, "mas", 26, true);
            }
            return;
        }
        if (chico) {
            Sups.Uno u = s.lista.get(s.indice);
            suelto(l, u, 0, 0, w, h);
            l.zonas(0, 0, w, h, 1);
            l.zona(0, 0, "sup:" + u.id, u.rotulo());
            return;
        }
        if (l.alto() && !l.media()) {
            // Cada suplemento en un renglón, con sus últimos siete días.
            int caben = entre((int) ((h + CORTE) / 44), 1, 4), k = Math.min(n, caben);
            float al = Math.min(74, (h - CORTE * (k - 1)) / k), izq = (w - CORTE) / 2f, cel = (w - izq - CORTE - 3 * 6) / 7f;
            float sobra = h - al * k - CORTE * (k - 1);
            al += sobra / k;
            int[] cols = new int[k];
            for (int i = 0; i < k; i++) {
                Sups.Uno u = s.lista.get(i);
                float y = i * (al + CORTE), cy = y + al / 2f;
                pieza(l, 0, y, izq, y + al, NEGRO);
                disco(l, u, 29, cy, 36, 28);
                texto(l, u.nombre, 55, u.dosis > 1 || (i == k - 1 && n > k) ? cy : cy + 4.6f, 13, u.lleno() ? CLARO : SUAVE, TEXTO, -1, izq - 62);
                if (i == k - 1 && n > k) { texto(l, "y " + (n - k) + " más", 55, cy + 14, 11, SUAVE, TEXTO, -1, izq - 62); }
                else if (u.dosis > 1) texto(l, u.van + " de " + u.dosis, 55, cy + 14, 11, SUAVE, TEXTO, -1, izq - 62);
                for (int j = 0; j < 7; j++) {
                    float x = izq + CORTE + j * (cel + 3);
                    boolean esHoy = j == 6;
                    // Tomado, la pieza llena (a medias si faltan tomas): el verde fuerte es lo de hoy,
                    // los días de antes van en el hondo.
                    Path q = pieza(l, x, y, x + cel, y + al, NEGRO);
                    if (u.siete[j] > 0) {
                        l.c.save();
                        l.c.clipPath(q);
                        l.c.drawRect(x, y + al * (1 - u.siete[j]), x + cel, y + al, pincel(esHoy ? VERDE : VERDE_HONDO));
                        l.c.restore();
                    }
                    if (i == 0) texto(l, s.letras[j], x + cel / 2f, y + 17, 11, u.siete[j] < 1 ? esHoy ? CLARO : SUAVE : esHoy ? NEGRO : CLARO, TEXTO, 0, cel);
                }
                // El nombre anota; los días sólo se miran, y tocarlos abre la app.
                cols[i] = 2;
                l.zona(i, 0, "sup:" + u.id, u.rotulo());
                l.zona(i, 1, "abrir:suplementos", "Ver los suplementos");
            }
            l.zonas(0, 0, w, h, cols);
            return;
        }
        int porFila = l.alto() ? 2 : entre((int) ((w + CORTE) / 56), 2, 5), filas = l.alto() ? entre((n + 1) / 2, 1, h > 230 ? 3 : 2) : 1;
        int lugares = porFila * filas, k = Math.min(n, lugares);
        boolean masAlla = n > lugares;
        if (filas == 1) porFila = k;
        int[] cols = new int[filas];
        float al = (h - CORTE * (filas - 1)) / filas;
        for (int i = 0; i < k; i++) {
            int f = i / porFila, enEsta = Math.min(porFila, k - f * porFila), c = i % porFila;
            float an = (w - CORTE * (enEsta - 1)) / enEsta, x = c * (an + CORTE), y = f * (al + CORTE);
            cols[f] = enEsta;
            if (masAlla && i == k - 1) {
                pieza(l, x, y, x + an, y + al, NEGRO);
                texto(l, "+" + (n - k + 1), x + an / 2f, y + al / 2f + 8, 22, SUAVE, ANGOSTA, 0, an - 8);
                l.zona(f, c, "abrir:suplementos", "Ver los demás");
                continue;
            }
            Sups.Uno u = s.lista.get(i);
            suelto(l, u, x, y, x + an, y + al);
            l.zona(f, c, "sup:" + u.id, u.rotulo());
        }
        l.zonas(0, 0, w, h, cols);
    }

    // ══ LA SEMANA ═══════════════════════════════════════════════════════
    /** Siete discos, uno por día: el verde sube según las series que hiciste. */
    private static void dias(Lienzo l, Semana s, float x0, float y0, float x1, float y1) {
        float an = (x1 - x0 - 3 * 6) / 7f, al = y1 - y0;
        for (int i = 0; i < 7; i++) {
            float x = x0 + i * (an + 3), cx = x + an / 2f;
            boolean hecho = s.series[i] > 0, esHoy = i == s.hoy;
            Path q = pieza(l, x, y0, x + an, y1, NEGRO);
            if (hecho) {
                l.c.save();
                l.c.clipPath(q);
                l.c.drawRect(x, y1 - Math.max(24, (al - 22) * (0.45f + 0.55f * s.series[i] / s.max)), x + an, y1, pincel(VERDE));
                l.c.restore();
            } else if (s.planeado[i]) {
                float g = Math.min(12, an * 0.42f);
                l.c.drawRoundRect(new RectF(cx - g / 2f, y1 - 14, cx + g / 2f, y1 - 9.5f), 2.2f, 2.2f, pincel(VERDE));
            }
            if (esHoy) { l.c.save(); l.c.clipPath(q); l.c.drawPath(q, trazo(CLARO, 3)); l.c.restore(); }
            texto(l, "LMMJVSD".substring(i, i + 1), cx, y0 + 17, 11.5f, esHoy ? CLARO : SUAVE, TEXTO, 0, an);
        }
    }

    /** Récord, Racha y Volumen, los widgets de antes: el dato que eligió esa persona. */
    private static void foco(Lienzo l, Semana s) {
        float w = l.w, h = l.h;
        pieza(l, 0, 0, w, h, NEGRO);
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
                    l.c.drawRoundRect(new RectF(x, base - a, x + paso - 5, base), 3, 3, pincel(i == s.columnas.length - 1 ? VERDE : l.placa(NEGRO3)));
                }
            }
    }

    private static void cuenta(Lienzo l, Semana s, float x0, float y0, float x1, float y1, float tam, String abajo) {
        boolean si = s.cumplida();
        pieza(l, x0, y0, x1, y1, si ? VERDE : NEGRO);
        float cy = (y0 + y1) / 2f, cx = (x0 + x1) / 2f;
        texto(l, s.cuenta(), cx, cy + 4, tam, si ? NEGRO : CLARO, ANGOSTA, 0, x1 - x0 - 10);
        texto(l, abajo, cx, cy + 21, 11.5f, si ? NEGRO : SUAVE, TEXTO, 0, x1 - x0 - 8);
    }

    static void semana(Lienzo l, Semana s) {
        float w = l.w, h = l.h;
        l.p.raiz = "abrir:progreso";
        l.p.dice = s.dice();
        String abajo = s.racha >= 2 ? "racha " + s.racha : "días";
        if (s.delFoco() != null && (l.media() || !l.alto())) { foco(l, s); return; }
        if (l.uno()) { cuenta(l, s, 0, 0, w, h, 30, s.cumplida() ? "cumplida" : s.rotulo()); return; }
        if (!l.alto()) {
            if (l.media()) { dias(l, s, 0, 0, w, h); return; }
            float an = 76;
            cuenta(l, s, 0, 0, an, h, 31, abajo);
            dias(l, s, an + CORTE, 0, w, h);
            return;
        }
        if (l.media()) {
            float corte = h * 0.44f;
            boolean si = s.cumplida();
            pieza(l, 0, 0, w, corte, si ? VERDE : NEGRO);
            float an = texto(l, s.cuenta(), M, corte / 2f + 5, 32, si ? NEGRO : CLARO, ANGOSTA, -1, w * 0.5f);
            texto(l, "días", M + an + 6, corte / 2f + 5, 14, si ? NEGRO : SUAVE, TEXTO, -1, 60);
            texto(l, s.rachaTexto(), M, corte / 2f + 23, 12.5f, si ? NEGRO : SUAVE, TEXTO, -1, w - 2 * M);
            dias(l, s, 0, corte + CORTE, w, h);
            return;
        }
        float corte = (h - CORTE) * 0.54f, y = corte + CORTE;
        cuenta(l, s, 0, 0, 76, corte, 31, "días");
        dias(l, s, 76 + CORTE, 0, w, corte);
        // Abajo, lo que se va juntando: la racha, el volumen y el último récord.
        float a = (76), b = a + CORTE + (w - 76 - 2 * CORTE) * 0.5f, cy = (y + h) / 2f;
        pieza(l, 0, y, a, h, NEGRO);
        texto(l, String.valueOf(s.racha), a / 2f, cy + 4, 27, CLARO, ANGOSTA, 0, a - 10);
        texto(l, s.racha == 1 ? "semana" : "semanas", a / 2f, cy + 20, 11.5f, SUAVE, TEXTO, 0, a - 8);
        pieza(l, a + CORTE, y, b, h, NEGRO);
        float x = a + CORTE + 12, libre = b - x - 10;
        if (s.columnas != null) {
            float col = 4, tot = s.columnas.length * (col + 2.2f) - 2.2f;
            // Angosto, el número manda: sin columnas.
            if (libre - tot - 7 < ancho(s.volumen, 17, ANGOSTA)) tot = -7;
            else for (int i = 0; i < s.columnas.length; i++) {
                float al = Math.max(3, 30 * s.columnas[i]), xx = b - 11 - tot + i * (col + 2.2f);
                l.c.drawRoundRect(new RectF(xx, cy + 15 - al, xx + col, cy + 15), 1.8f, 1.8f, pincel(i == s.columnas.length - 1 ? VERDE : l.placa(NEGRO3)));
            }
            libre -= tot + 7;
            texto(l, s.volumen, x, cy + 2, 21, CLARO, ANGOSTA, -1, libre);
            texto(l, s.unidad, x, cy + 18, 11.5f, SUAVE, TEXTO, -1, libre);
        } else parrafo(l, "Tus kilos van acá", x, y + 8, libre, h - y - 16, 12.5f, 10.5f, SUAVE, TEXTO, -1, 0);
        pieza(l, b + CORTE, y, w, h, NEGRO);
        x = b + CORTE + 12; libre = w - x - 10;
        if (s.record.isEmpty()) parrafo(l, "Tu próximo récord va acá", x, y + 8, libre, h - y - 16, 12.5f, 10.5f, SUAVE, TEXTO, -1, 0);
        else {
            // Angosto, la copa va arriba y el número entra entero.
            boolean angosto = ancho(s.record, 18, ANGOSTA) > libre - 19;
            icono(l.c, "copa", x + 7, angosto ? cy - 20 : cy - 4, 17, ORO);
            texto(l, angosto ? s.recordEn(16, libre) : s.record, x + (angosto ? 0 : 19), angosto ? cy + 6 : cy + 2, 18, CLARO, ANGOSTA, -1, libre - (angosto ? 0 : 19));
            texto(l, s.recordEj, x, cy + (angosto ? 22 : 18), 11.5f, SUAVE, TEXTO, -1, libre);
        }
    }

    // ══ KETTLE ══════════════════════════════════════════════════════════
    /** Kettle asomando desde el piso de su pieza. */
    private static void asoma(Lienzo l, Path q, float cx, float piso, float tam, int cara) {
        l.c.save();
        l.c.clipPath(q);
        WidgetDibujo.kettle(l.c, cx, piso - tam * 0.40f, tam, cara);
        l.c.restore();
    }

    /**
     * Kettle en su pieza y lo que dice en la otra. Con varios consejos, la pieza
     * del texto es una tarjeta por consejo: o la que toca, dibujada acá, o todas
     * aparte (`mazo`) para pasarlas con el dedo.
     */
    static void kettle(Lienzo l, Dicho k, int cual, boolean mazo) {
        float w = l.w, h = l.h;
        if (l.uno()) { asoma(l, pieza(l, 0, 0, w, h, NEGRO), w / 2f, h, Math.min(w, h) * 1.02f, k.cara); return; }
        float[] t; // la pieza del texto
        if (l.alto() && l.media()) {
            float corte = h * 0.46f;
            asoma(l, pieza(l, 0, corte + CORTE, w, h, NEGRO), w / 2f, h, (h - corte) * 1.06f, k.cara);
            t = new float[]{0, 0, w, corte};
        } else {
            float an = l.media() ? 58 : l.alto() ? Math.min(w * 0.42f, h * 0.9f) : Math.min(88, h * 1.05f);
            asoma(l, pieza(l, 0, 0, an, h, NEGRO), an / 2f, h, Math.min(an * (l.alto() ? 1.16f : 1.02f), h * 1.02f), k.cara);
            t = new float[]{an + CORTE, 0, w, h};
        }
        // En media fila no entra una frase: va lo corto, sin mazo.
        List<String> van = new ArrayList<>();
        if (l.alto() || !l.media()) {
            Canvas c = l.c;
            l.c = new Canvas(); // sólo para medir
            for (String s : k.textos) if (frase(l, s, t, true) > 0) van.add(s);
            l.c = c;
        }
        int n = van.size();
        if (n < 2) {
            pieza(l, t[0], t[1], t[2], t[3], NEGRO);
            if (n == 0 || frase(l, van.get(0), t, false) == 0) {
                boolean arriba = l.alto() && l.media();
                float x = t[0] + M, y = arriba ? 11 : 8;
                parrafo(l, k.corto, x, y, t[2] - x - (arriba ? M : 12), t[3] - 2 * y, arriba ? 22 : 20, arriba ? 13 : 12, CLARO, ANGOSTA, -1, 0);
            }
            return;
        }
        if (!mazo) {
            int i = Math.floorMod(cual, n);
            tarjeta(l, van.get(i), t, i, n);
            float cy = (t[1] + t[3]) / 2f, alto = Math.min(t[3] - t[1], 72);
            l.p.dice = "Kettle: " + van.get(i);
            l.zonas(t[2] - 48, cy - alto / 2f, t[2], cy + alto / 2f, 1);
            l.zona(0, 0, "consejo", "Otro consejo");
            return;
        }
        WidgetDibujo.Mazo m = l.p.mazo = new WidgetDibujo.Mazo();
        m.x = Math.round(t[0] * l.d); m.y = Math.round(t[1] * l.d);
        m.w = Math.round(t[2] * l.d) - m.x; m.h = Math.round(t[3] * l.d) - m.y;
        // El sistema le pone un tope a la memoria de cada widget: uno muy grande va con algo menos de resolución.
        float e = Math.min(1, (float) Math.sqrt(2_000_000.0 / ((double) m.w * m.h * n)));
        Canvas c = l.c;
        boolean trasluz = l.trasluz;
        l.trasluz = false; // la transparencia la pone el mazo entero
        for (int i = 0; i < n; i++) {
            Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(m.w * e)), Math.max(1, Math.round(m.h * e)), Bitmap.Config.ARGB_8888);
            l.c = new Canvas(b);
            l.c.scale(l.d * e, l.d * e);
            l.c.translate(-t[0], -t[1]);
            tarjeta(l, van.get(i), t, i, n);
            m.tarjetas.add(b);
            m.textos.add(van.get(i));
        }
        l.c = c;
        l.trasluz = trasluz;
    }

    /** La frase en su pieza, lo más grande que entre; 0 si no entra. */
    private static float frase(Lienzo l, String s, float[] t, boolean conPuntos) {
        boolean arriba = l.alto() && l.media();
        float x = t[0] + M, y = arriba ? 11 : 10, libre = t[2] - x - (arriba ? M : 12) - (conPuntos ? 10 : 0);
        return parrafo(l, s, x, y, libre, t[3] - 2 * y, arriba ? 17 : l.alto() ? 20 : 16, 12, CLARO, TEXTO, -1, 0);
    }

    /** Un consejo, con los puntitos en columna: dicen cuál es y que se pasa hacia arriba o abajo. */
    private static void tarjeta(Lienzo l, String s, float[] t, int i, int n) {
        pieza(l, t[0], t[1], t[2], t[3], NEGRO);
        frase(l, s, t, true);
        float x = t[2] - 11, paso = 9, y = (t[1] + t[3]) / 2f - paso * (n - 1) / 2f;
        for (int k = 0; k < n; k++, y += paso) {
            if (k == i) l.c.drawRoundRect(new RectF(x - 2, y - 5, x + 2, y + 5), 2, 2, pincel(VERDE));
            else l.c.drawCircle(x, y + (k < i ? -1.5f : 1.5f), 2, pincel(0xFF5A5E6C));
        }
    }
}

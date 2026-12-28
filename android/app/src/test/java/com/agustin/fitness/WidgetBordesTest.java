package com.agustin.fitness;

import android.content.Context;

import androidx.test.core.app.ApplicationProvider;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

/** Tamaños y datos raros (en densidad 1, que es más rápido): nada puede romper el dibujo. */
@RunWith(RobolectricTestRunner.class)
@Config(qualifiers = "w411dp-h891dp-mdpi")
public class WidgetBordesTest {
    private static final String HOY = "2026-12-17";
    private final Context ctx = ApplicationProvider.getApplicationContext();

    @Test public void raros() throws Exception {
        // Ningún tamaño ni dato raro puede romper el dibujo.
        int[] ws = {40, 100, 130, 214, 216, 300, 600}, hs = {40, 65, 110, 139, 141, 240, 330};
        for (String tipo : new String[]{"hoy", "descanso", "sup", "sup1", "semana", "semana:record", "semana:volumen", "kettle"}) for (int w : ws) for (int h : hs)
            for (String e : new String[]{"normal", "vacio", "largo", "sesion"}) {
                WidgetDibujo.plano(ctx, tipo, w, h, WidgetFotosTest.estado(e), HOY, null, null, 9, true, false);
                if ("kettle".equals(tipo)) WidgetDibujo.plano(ctx, tipo, w, h, WidgetFotosTest.estado(e), HOY, null, null, 0, false, true, true);
                if ("descanso".equals(tipo)) WidgetDibujo.plano(ctx, tipo, w, h, WidgetFotosTest.base(), HOY, null, WidgetFotosTest.vivo("corre"), 0, false, false);
            }
    }
}

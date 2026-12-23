package com.agustin.fitness;

import android.content.Context;
import android.content.SharedPreferences;

/** Cómo se ve cada widget puesto: su estilo y su fondo. Sin elegir nada, los de fábrica. */
final class WidgetAjustes {
    private WidgetAjustes() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("modusfit_widget_aspecto", Context.MODE_PRIVATE); }

    static String estilo(Context c, int id) { return prefs(c).getString("estilo_" + id, WidgetDibujo.ESTILO); }
    static boolean trasluz(Context c, int id) { return prefs(c).getBoolean("trasluz_" + id, false); }

    static void guardar(Context c, int id, String estilo, boolean trasluz) {
        prefs(c).edit().putString("estilo_" + id, estilo).putBoolean("trasluz_" + id, trasluz).apply();
    }

    static void olvidar(Context c, int id) { prefs(c).edit().remove("estilo_" + id).remove("trasluz_" + id).apply(); }
}

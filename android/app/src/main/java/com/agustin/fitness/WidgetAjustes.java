package com.agustin.fitness;

import android.content.Context;
import android.content.SharedPreferences;

/** Cómo se ve cada widget puesto: negro (de fábrica) o traslúcido. */
final class WidgetAjustes {
    private WidgetAjustes() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("modusfit_widget_aspecto", Context.MODE_PRIVATE); }

    static boolean trasluz(Context c, int id) { return prefs(c).getBoolean("trasluz_" + id, false); }

    static void guardar(Context c, int id, boolean trasluz) {
        prefs(c).edit().putBoolean("trasluz_" + id, trasluz).apply();
    }

    /** Por qué consejo de Kettle van los toques en los puntitos. */
    static int consejo(Context c, int id) { return prefs(c).getInt("consejo_" + id, 0); }

    static void otroConsejo(Context c, int id) { prefs(c).edit().putInt("consejo_" + id, (consejo(c, id) + 1) % 60).commit(); }

    static void primerConsejo(Context c, int id) { if (consejo(c, id) != 0) prefs(c).edit().remove("consejo_" + id).apply(); }

    static void olvidar(Context c, int id) { prefs(c).edit().remove("trasluz_" + id).remove("consejo_" + id).apply(); }
}

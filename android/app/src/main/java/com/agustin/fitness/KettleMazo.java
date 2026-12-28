package com.agustin.fitness;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.util.TypedValue;
import android.widget.RemoteViews;

import androidx.annotation.RequiresApi;

/**
 * Los consejos de Kettle, para pasar con el dedo (28/12/2026). Un widget no
 * puede leer un deslizamiento de costado (es el que cambia de página en el
 * inicio): las colecciones de RemoteViews se mueven hacia arriba y abajo
 * (developer.android.com/develop/ui/views/appwidgets/collections). De ellas va
 * StackView, que acompaña el dedo y encaja de a una; una ListView puede quedar
 * frenada entre dos consejos.
 *
 * Las tarjetas van con setRemoteAdapter(int, RemoteCollectionItems), de Android
 * 12. El widget no se entera de los deslizamientos: el toque en los puntitos
 * lleva su propia cuenta (`cual`), y al deslizar y después tocar puede no venir
 * justo la siguiente. (showNext no sirve: Android 16 le manda al inicio el
 * widget entero y lo descarta.) En un Android anterior se ve una por vez y se
 * cambia tocando.
 */
@RequiresApi(31)
final class KettleMazo {
    private KettleMazo() {}

    // Cómo reparte su lugar StackView (StackView.java de AOSP): cada tarjeta
    // mide el 90 % y las de atrás asoman arriba en el 10 % que queda; alrededor
    // de cada una deja 4 dp. El mazo se agranda y se corre para que la de
    // adelante caiga justo en su pieza y lo demás quede recortado.
    private static final float PARTE = 0.9f, MARCO = 4;
    /** Cuántas veces se puede pasar la lista entera, para cada lado. */
    private static final int VUELTAS = 6;

    static RemoteViews armar(Context ctx, int id, WidgetDibujo.Plano p, PendingIntent abrir, PendingIntent plantilla, boolean trasluz, int cual) {
        WidgetDibujo.Mazo m = p.mazo;
        int px = TypedValue.COMPLEX_UNIT_PX, marco = (int) Math.ceil(ctx.getResources().getDisplayMetrics().density * MARCO);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_mazo);
        v.setImageViewBitmap(R.id.modus_widget_imagen, p.bmp);
        v.setOnClickPendingIntent(R.id.today_widget_root, abrir);
        v.setContentDescription(R.id.today_widget_root, "Kettle");

        v.setViewLayoutWidth(R.id.mazo_caja, m.w, px);
        v.setViewLayoutHeight(R.id.mazo_caja, m.h, px);
        v.setViewLayoutMargin(R.id.mazo_caja, RemoteViews.MARGIN_LEFT, m.x, px);
        v.setViewLayoutMargin(R.id.mazo_caja, RemoteViews.MARGIN_TOP, m.y, px);
        float ancho = (m.w + 2 * marco) / PARTE, alto = (m.h + 2 * marco) / PARTE;
        v.setViewLayoutWidth(R.id.mazo, ancho, px);
        v.setViewLayoutHeight(R.id.mazo, alto, px);
        v.setViewLayoutMargin(R.id.mazo, RemoteViews.MARGIN_LEFT, -marco, px);
        v.setViewLayoutMargin(R.id.mazo, RemoteViews.MARGIN_TOP, -marco - alto * (1 - PARTE), px);
        // Traslúcido, las tarjetas son opacas entre sí (si no, se leería la de
        // atrás) y lo que deja ver el fondo de pantalla es el mazo entero.
        v.setFloat(R.id.mazo, "setAlpha", trasluz ? 0xB8 / 255f : 1f);

        RemoteViews.RemoteCollectionItems.Builder items = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1);
        // Para que dé la vuelta, los consejos van repetidos y se arranca en el
        // medio. No se usa loopViews: con eso, cada actualización del widget deja
        // tarjetas vacías (AdapterViewAnimator.refreshChildren borra las que
        // pasan del final; visto en el emulador el 28/12/2026). Repetirlos no
        // pesa: las imágenes viajan una vez. Y van al revés, porque llevar la
        // tarjeta hacia arriba trae la anterior: así viene la que sigue.
        int n = m.tarjetas.size();
        for (int k = 0; k < n * VUELTAS * 2 + 1; k++) {
            int i = Math.floorMod(-k, n);
            RemoteViews t = new RemoteViews(ctx.getPackageName(), R.layout.widget_tarjeta);
            t.setImageViewBitmap(R.id.tarjeta, m.tarjetas.get(i));
            t.setContentDescription(R.id.tarjeta, "Kettle: " + m.textos.get(i));
            t.setOnClickFillInIntent(R.id.tarjeta, new Intent());
            items.addItem(k, t);
        }
        v.setRemoteAdapter(R.id.mazo, items.build());
        v.setDisplayedChild(R.id.mazo, n * VUELTAS - Math.floorMod(cual, n * VUELTAS));
        v.setPendingIntentTemplate(R.id.mazo, plantilla);
        v.setOnClickPendingIntent(R.id.mazo_sigue, ModusWidget.otroConsejo(ctx, id));
        v.setContentDescription(R.id.mazo_sigue, "Otro consejo");
        return v;
    }
}

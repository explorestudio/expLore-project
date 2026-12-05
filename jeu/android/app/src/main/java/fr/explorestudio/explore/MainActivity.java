package fr.explorestudio.explore;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    // Barre de navigation du bas (retour, accueil…) cachée pendant le jeu
    // (demande de David, 06/12/2026). Un glissement depuis le bord du bas la
    // fait réapparaître un instant, par-dessus le jeu. Réappliqué à chaque
    // retour au premier plan : Android la remontre après un changement d'appli.
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) cacherBarreNavigation();
    }

    private void cacherBarreNavigation() {
        WindowInsetsControllerCompat controle = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controle.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controle.hide(WindowInsetsCompat.Type.navigationBars());
    }
}

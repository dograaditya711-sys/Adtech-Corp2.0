package com.adtechcorp.app;

import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableMaxRefreshRate();
    }

    @Override
    public void onResume() {
        super.onResume();
        enableMaxRefreshRate();
    }

    @SuppressWarnings("deprecation")
    private void enableMaxRefreshRate() {
        Window window = getWindow();
        if (window == null) return;

        Display display = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            display = getDisplay();
        }
        if (display == null) {
            display = getWindowManager().getDefaultDisplay();
        }
        if (display == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Display.Mode currentMode = display.getMode();
            Display.Mode[] supportedModes = display.getSupportedModes();
            Display.Mode bestMode = currentMode;

            for (Display.Mode mode : supportedModes) {
                if (mode.getPhysicalWidth() == currentMode.getPhysicalWidth()
                        && mode.getPhysicalHeight() == currentMode.getPhysicalHeight()
                        && mode.getRefreshRate() > bestMode.getRefreshRate()) {
                    bestMode = mode;
                }
            }

            WindowManager.LayoutParams params = window.getAttributes();
            params.preferredDisplayModeId = bestMode.getModeId();
            params.preferredRefreshRate = bestMode.getRefreshRate();
            window.setAttributes(params);
        }
    }
}
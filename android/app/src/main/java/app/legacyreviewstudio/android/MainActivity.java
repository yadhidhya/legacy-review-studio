package app.legacyreviewstudio.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import androidx.browser.customtabs.CustomTabsIntent;

public final class MainActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.workspace_launcher);
        View openButton = findViewById(R.id.open_workspace);
        openButton.setOnClickListener(view -> openWorkspace());
        if (state == null) {
            openButton.post(this::openWorkspace);
        }
    }

    private void openWorkspace() {
        View error = findViewById(R.id.browser_error);
        error.setVisibility(View.GONE);
        Uri workspace = Uri.parse(getString(R.string.launch_url));
        try {
            new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, workspace);
        } catch (ActivityNotFoundException | SecurityException ignored) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, workspace).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (ActivityNotFoundException | SecurityException unavailable) {
                error.setVisibility(View.VISIBLE);
            }
        }
    }
}

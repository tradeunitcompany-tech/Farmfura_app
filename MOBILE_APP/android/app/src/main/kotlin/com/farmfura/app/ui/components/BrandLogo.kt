package com.farmfura.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.farmfura.app.R

@Composable
fun FadedBackgroundLogo(
    modifier: Modifier = Modifier,
    alpha: Float = 0.05f,
    size: Dp = 300.dp
) {
    Box(modifier = modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Image(
            painter = painterResource(id = R.drawable.ic_launcher_foreground),
            contentDescription = null,
            modifier = Modifier
                .size(size)
                .alpha(alpha),
            contentScale = ContentScale.Fit
        )
    }
}

@Composable
fun TopLeftAppIcon(
    modifier: Modifier = Modifier,
    size: Dp = 40.dp
) {
    Image(
        painter = painterResource(id = R.drawable.ic_launcher_foreground),
        contentDescription = "FARMFURA Logo",
        modifier = modifier
            .padding(8.dp)
            .size(size)
    )
}

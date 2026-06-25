package com.farmfura.app.ui.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.farmfura.app.ui.screens.auth.LoginScreen
import com.farmfura.app.ui.screens.home.HomeScreen
import com.farmfura.app.ui.screens.cart.CartScreen
import com.farmfura.app.ui.screens.cart.CheckoutScreen
import com.farmfura.app.ui.screens.cart.OrderStatusScreen
import com.farmfura.app.ui.screens.profile.ProfileScreen

import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import com.farmfura.app.ui.screens.SplashViewModel

import com.farmfura.app.ui.screens.admin.AdminDashboardScreen

import com.farmfura.app.ui.screens.home.ProductDetailScreen
import com.farmfura.app.ui.screens.profile.OrderHistoryScreen
import com.farmfura.app.ui.screens.chat.ChatScreenPremium
import com.farmfura.app.ui.screens.admin.ai.AdminChatScreen
import com.farmfura.app.ui.screens.onboarding.OnboardingScreen

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.farmfura.app.R

@Composable
fun FarmfuraNavigation(
    splashViewModel: SplashViewModel = hiltViewModel()
) {
    val navController = rememberNavController()
    val startDestination by splashViewModel.startDestination.collectAsState()

    if (startDestination == null) {
        // Splash Screen UI
        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(id = R.drawable.ic_launcher_foreground),
                contentDescription = "Splash Logo",
                modifier = Modifier.size(200.dp)
            )
        }
        return
    }

    NavHost(
        navController = navController,
        startDestination = startDestination!!
    ) {
        composable("onboarding") {
            OnboardingScreen(
                onFinish = {
                    splashViewModel.completeOnboarding()
                }
            )
        }
        composable(Screen.Login.route) {
            LoginScreen(
                onLoginSuccess = { isAdmin ->
                    val destination = if (isAdmin) Screen.AdminDashboard.route else Screen.Home.route
                    navController.navigate(destination) {
                        popUpTo(Screen.Login.route) { inclusive = true }
                    }
                }
            )
        }
        composable(Screen.AdminDashboard.route) {
            AdminDashboardScreen(
                onLogout = {
                    navController.navigate(Screen.Login.route) {
                        popUpTo(0)
                    }
                },
                onNavigateToAiChat = {
                    navController.navigate(Screen.AdminAiChat.route)
                }
            )
        }
        composable(Screen.AdminAiChat.route) {
            AdminChatScreen(
                onBack = { navController.popBackStack() }
            )
        }
        composable(Screen.Home.route) {
            HomeScreen(
                onNavigateToCart = { navController.navigate(Screen.Cart.route) },
                onNavigateToProfile = { navController.navigate(Screen.Profile.route) },
                onNavigateToChat = { navController.navigate(Screen.AiChat.route) },
                onProductClick = { productId ->
                    navController.navigate(Screen.ProductDetail.createRoute(productId))
                }
            )
        }
        composable(
            route = Screen.ProductDetail.route,
            arguments = listOf(androidx.navigation.navArgument("productId") { type = androidx.navigation.NavType.StringType })
        ) { backStackEntry ->
            val productId = backStackEntry.arguments?.getString("productId") ?: ""
            ProductDetailScreen(
                productId = productId,
                onBack = { navController.popBackStack() }
            )
        }
        composable(Screen.Cart.route) {
            CartScreen(
                onBack = { navController.popBackStack() },
                onNavigateToCheckout = { navController.navigate(Screen.Checkout.route) }
            )
        }
        composable(Screen.Checkout.route) {
            CheckoutScreen(
                onBack = { navController.popBackStack() },
                onOrderPlaced = {
                    navController.navigate(Screen.OrderStatus.route) {
                        popUpTo(Screen.Home.route)
                    }
                }
            )
        }
        composable(Screen.OrderStatus.route) {
            OrderStatusScreen(
                onContinueShopping = {
                    navController.navigate(Screen.Home.route) {
                        popUpTo(Screen.Home.route) { inclusive = true }
                    }
                }
            )
        }
        composable(Screen.Profile.route) {
            ProfileScreen(
                onBack = { navController.popBackStack() },
                onNavigateToOrders = { navController.navigate(Screen.OrderHistory.route) },
                onLogout = {
                    navController.navigate(Screen.Login.route) {
                        popUpTo(0)
                    }
                }
            )
        }
        composable(Screen.OrderHistory.route) {
            OrderHistoryScreen(
                onBack = { navController.popBackStack() }
            )
        }
        composable(Screen.AiChat.route) {
            ChatScreenPremium(
                onBack = { navController.popBackStack() }
            )
        }
    }
}

package com.farmfura.app.ui.navigation

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object Login : Screen("login")
    object Home : Screen("home")
    object Cart : Screen("cart")
    object Profile : Screen("profile")
    object OrderHistory : Screen("orders")
    object Checkout : Screen("checkout")
    object OrderStatus : Screen("order_status")
    object AdminDashboard : Screen("admin_dashboard")
    object AdminAiChat : Screen("admin_ai_chat")
    object AiChat : Screen("ai_chat")
    object ProductDetail : Screen("product/{productId}") {
        fun createRoute(productId: String) = "product/$productId"
    }
}

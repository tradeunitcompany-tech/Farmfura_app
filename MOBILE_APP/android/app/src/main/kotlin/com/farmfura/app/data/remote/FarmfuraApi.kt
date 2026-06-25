package com.farmfura.app.data.remote

import com.farmfura.app.domain.model.Order
import com.farmfura.app.domain.model.Product
import com.farmfura.app.domain.model.User
import retrofit2.http.*

interface FarmfuraApi {

    @POST("auth/send-otp")
    suspend fun sendOtp(@Body request: OtpRequest): MessageResponse

    @POST("auth/verify-otp")
    suspend fun verifyOtp(@Body request: VerifyOtpRequest): LoginResponse

    @POST("auth/firebase-login")
    suspend fun firebaseLogin(@Body request: FirebaseLoginRequest): LoginResponse

    @GET("buyer/products")
    suspend fun getProducts(): List<Product>

    @GET("buyer/orders")
    suspend fun getMyOrders(): List<Order>

    @POST("buyer/orders")
    suspend fun placeOrder(
        @Body order: OrderRequest
    ): OrderResponse

    @POST("ai/chat")
    suspend fun chatWithAi(@Body request: ChatRequest): ChatResponse

    // Admin endpoints
    @GET("admin/summary")
    suspend fun getAdminSummary(): AdminSummary

    @GET("admin/orders")
    suspend fun getAllOrders(): List<Order>

    @PATCH("admin/orders/{id}/status")
    suspend fun updateOrderStatus(
        @Path("id") orderId: String,
        @Body statusRequest: StatusRequest
    ): Order

    @GET("admin/products")
    suspend fun getAllProducts(): List<Product>

    @PUT("admin/products/{id}")
    suspend fun updateProductPrice(
        @Path("id") productId: Int,
        @Body priceRequest: PriceRequest
    ): Product

    // Admin AI
    @GET("admin/ai/insights")
    suspend fun getAiInsights(): AiInsightsResponse

    @POST("admin/ai/chat")
    suspend fun adminAiChat(@Body request: ChatRequest): ChatResponse
}

data class OtpRequest(val phone: String)
data class MessageResponse(val message: String)
data class VerifyOtpRequest(val phone: String, val otp: String)
data class FirebaseLoginRequest(val idToken: String)
data class LoginResponse(val token: String, val user: User, val admin: Boolean = false)
data class OrderRequest(
    val items: List<OrderItemRequest>,
    val address: String, 
    val paymentMethod: String,
    val deliveryDate: String
)
data class OrderItemRequest(val productId: String, val quantity: Int)
data class OrderResponse(val message: String, val order: Order)
data class ChatRequest(val message: String, val lang: String)
data class ChatResponse(val response: String)

data class AiInsightsResponse(
    val insights: List<String>,
    val recommendations: List<AiRecommendation>,
    val forecast: String
)

data class AiRecommendation(
    val title: String,
    val priority: String,
    val impact: String,
    val action: String
)

data class AdminSummary(
    val pendingOrdersCount: Int,
    val totalProducts: Int,
    val totalOrders: Int,
    val totalUsers: Int,
    val completedOrdersCount: Int,
    val totalRevenue: Double
)
data class StatusRequest(val status: String)
data class PriceRequest(val price: Double)

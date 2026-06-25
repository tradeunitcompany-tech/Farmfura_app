package com.farmfura.app.domain.model

data class Order(
    val id: String,
    val legacyId: String?,
    val buyerId: String?,
    val phone: String,
    val customer: String,
    val items: List<OrderItem>,
    val subtotal: Double,
    val deliveryFee: Double,
    val total: Double,
    val address: Address?,
    val deliveryDate: String,
    val deliverySlot: String?,
    val paymentMethod: String,
    val status: String,
    val createdAt: String
)

data class OrderItem(
    val productId: String,
    val name: String,
    val names: Map<String, String>,
    val unit: String,
    val image: String?,
    val price: Double,
    val quantity: Int
)

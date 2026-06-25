package com.farmfura.app.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cart_items")
data class CartItem(
    @PrimaryKey val productId: String,
    val name: String,
    val price: Double,
    val unit: String,
    val image: String?,
    val quantity: Int
)

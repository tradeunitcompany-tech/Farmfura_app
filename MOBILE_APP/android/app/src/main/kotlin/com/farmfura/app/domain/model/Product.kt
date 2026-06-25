package com.farmfura.app.domain.model

data class Product(
    val id: String,
    val legacyId: Int?,
    val name: String,
    val names: Map<String, String>,
    val category: String,
    val unit: String,
    val image: String?,
    val price: Double?,
    val stock: Int,
    val isCustom: Boolean,
    val inStock: Boolean
)

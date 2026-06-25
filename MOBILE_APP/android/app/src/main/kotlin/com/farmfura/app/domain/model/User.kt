package com.farmfura.app.domain.model

data class User(
    val firebaseUid: String?,
    val phone: String,
    val name: String,
    val role: String,
    val addresses: List<Address>
)

data class Address(
    val id: Long,
    val name: String,
    val address: String,
    val city: String,
    val pin: String,
    val lat: Double?,
    val lon: Double?
)

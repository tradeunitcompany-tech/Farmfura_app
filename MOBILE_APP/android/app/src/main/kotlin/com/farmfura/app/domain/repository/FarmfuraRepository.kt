package com.farmfura.app.domain.repository

import com.farmfura.app.domain.model.Order
import com.farmfura.app.domain.model.Product
import com.farmfura.app.data.remote.LoginResponse
import kotlinx.coroutines.flow.Flow

interface FarmfuraRepository {
    suspend fun getProducts(): Result<List<Product>>
    suspend fun sendOtp(phone: String): Result<String>
    suspend fun verifyOtp(phone: String, otp: String): Result<LoginResponse>
    suspend fun firebaseLogin(idToken: String): Result<LoginResponse>
    suspend fun getMyOrders(): Result<List<Order>>
    // Add more as needed
}

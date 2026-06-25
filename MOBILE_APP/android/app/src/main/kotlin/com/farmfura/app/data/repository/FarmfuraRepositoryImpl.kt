package com.farmfura.app.data.repository

import com.farmfura.app.data.remote.*
import com.farmfura.app.domain.model.Order
import com.farmfura.app.domain.model.Product
import com.farmfura.app.domain.repository.FarmfuraRepository
import com.farmfura.app.util.SessionManager
import kotlinx.coroutines.flow.first
import javax.inject.Inject

class FarmfuraRepositoryImpl @Inject constructor(
    private val api: FarmfuraApi,
    private val sessionManager: SessionManager
) : FarmfuraRepository {

    override suspend fun getProducts(): Result<List<Product>> = try {
        Result.success(api.getProducts())
    } catch (e: Exception) {
        Result.failure(e)
    }

    override suspend fun sendOtp(phone: String): Result<String> = try {
        val response = api.sendOtp(OtpRequest(phone))
        Result.success(response.message)
    } catch (e: Exception) {
        Result.failure(e)
    }

    override suspend fun verifyOtp(phone: String, otp: String): Result<LoginResponse> = try {
        val response = api.verifyOtp(VerifyOtpRequest(phone, otp))
        sessionManager.saveSession(response.token, response.user.phone, response.admin)
        Result.success(response)
    } catch (e: Exception) {
        Result.failure(e)
    }

    override suspend fun firebaseLogin(idToken: String): Result<LoginResponse> = try {
        val response = api.firebaseLogin(FirebaseLoginRequest(idToken))
        sessionManager.saveSession(response.token, response.user.phone, response.admin)
        Result.success(response)
    } catch (e: Exception) {
        Result.failure(e)
    }

    override suspend fun getMyOrders(): Result<List<Order>> = try {
        Result.success(api.getMyOrders())
    } catch (e: Exception) {
        Result.failure(e)
    }
}

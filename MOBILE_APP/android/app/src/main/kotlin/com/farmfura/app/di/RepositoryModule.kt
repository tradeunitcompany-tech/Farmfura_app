package com.farmfura.app.di

import com.farmfura.app.data.repository.FarmfuraRepositoryImpl
import com.farmfura.app.domain.repository.FarmfuraRepository
import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {

    @Binds
    @Singleton
    abstract fun bindFarmfuraRepository(
        farmfuraRepositoryImpl: FarmfuraRepositoryImpl
    ): FarmfuraRepository
}

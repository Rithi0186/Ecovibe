package com.ecovibe.repository;

import com.ecovibe.model.CO2Log;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CO2LogRepository extends JpaRepository<CO2Log, String> {
    List<CO2Log> findByUserId(String userId);
}


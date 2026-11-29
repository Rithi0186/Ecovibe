package com.ecovibe.repository;

import com.ecovibe.model.CampusPoint;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampusPointRepository extends JpaRepository<CampusPoint, String> {
}


package com.ecovibe.repository;

import com.ecovibe.model.WasteReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WasteReportRepository extends JpaRepository<WasteReport, String> {
    List<WasteReport> findByUserId(String userId);
}


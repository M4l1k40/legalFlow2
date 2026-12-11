package com.legalflow.platform.service;

import com.legalflow.platform.domain.Firm;
import com.legalflow.platform.domain.FirmStatus;
import com.legalflow.platform.dto.FirmView;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.repository.FirmRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

/** Annuaire des cabinets validés, consultable par les utilisateurs connectés. */
@Service
public class FirmDirectoryService {

    private final FirmRepository firms;

    public FirmDirectoryService(FirmRepository firms) {
        this.firms = firms;
    }

    @Transactional(readOnly = true)
    public List<FirmView> search(String query, String city, String practiceArea) {
        String q = normalize(query);
        String c = normalize(city);
        String area = normalize(practiceArea);
        return firms.findByStatusOrderByNameAsc(FirmStatus.ACTIVE).stream()
                .filter(firm -> q.isEmpty() || contains(firm.getName(), q) || contains(firm.getCity(), q)
                        || contains(firm.getDescription(), q) || contains(firm.getPracticeAreas(), q))
                .filter(firm -> c.isEmpty() || contains(firm.getCity(), c))
                .filter(firm -> area.isEmpty() || contains(firm.getPracticeAreas(), area))
                .map(FirmView::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public FirmView get(UUID id) {
        Firm firm = firms.findById(id).filter(found -> found.getStatus() == FirmStatus.ACTIVE)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Firm not found."));
        return FirmView.from(firm);
    }

    @Transactional(readOnly = true)
    public List<FirmView> listAll() {
        return firms.findAllByOrderByNameAsc().stream().map(FirmView::from).toList();
    }

    @Transactional
    public FirmView setStatus(UUID id, FirmStatus status) {
        Firm firm = firms.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Firm not found."));
        firm.setStatus(status);
        return FirmView.from(firms.save(firm));
    }

    @Transactional(readOnly = true)
    public String nameOf(UUID id) {
        return firms.findById(id).map(Firm::getName).orElse("—");
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static boolean contains(String haystack, String needle) {
        return haystack != null && haystack.toLowerCase(Locale.ROOT).contains(needle);
    }
}

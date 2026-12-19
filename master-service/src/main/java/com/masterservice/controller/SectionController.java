package com.masterservice.controller;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.SectionRequestDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.service.SectionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/sections")
@RequiredArgsConstructor
public class SectionController {

    private final SectionService sectionService;

    @PostMapping
    public ResponseEntity<SectionResponseDto> create(@Valid @RequestBody SectionRequestDto dto) {
        return sectionService.createSection(dto);
    }

    @GetMapping("/questionnaire/{questionnaireId}")
    public ResponseEntity<List<SectionResponseDto>> getByQuestionnaire(@PathVariable Long questionnaireId) {
        return sectionService.getSectionsByQuestionnaireResponse(questionnaireId);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SectionResponseDto> update(@PathVariable Long id,
                                                     @Valid @RequestBody SectionRequestDto dto) {
        return sectionService.updateSection(id, dto);
    }

    @PutMapping("/questionnaire/{questionnaireId}/reorder")
    public ResponseEntity<List<SectionResponseDto>> reorder(@PathVariable Long questionnaireId,
                                                      @Valid @RequestBody List<QuestionOrderRequestDto> orders) {
        return sectionService.reorderSections(questionnaireId, orders);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        return sectionService.deleteSection(id);
    }
}

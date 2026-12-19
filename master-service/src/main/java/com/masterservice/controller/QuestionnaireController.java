package com.masterservice.controller;

import com.masterservice.dto.QuestionnaireRequestDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.service.QuestionnaireService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/questionnaires")
@RequiredArgsConstructor
public class QuestionnaireController {

    private final QuestionnaireService questionnaireService;

    @PostMapping
    public ResponseEntity<QuestionnaireResponseDto> create(@Valid @RequestBody QuestionnaireRequestDto dto) {
        return questionnaireService.createQuestionnaire(dto);
    }

    @GetMapping
    public ResponseEntity<List<QuestionnaireResponseDto>> getAll() {
        return questionnaireService.getAllQuestionnaires();
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> getById(@PathVariable Long id) {
        return questionnaireService.getQuestionnaireById(id);
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> update(@PathVariable Long id,
                                                           @Valid @RequestBody QuestionnaireRequestDto dto) {
        return questionnaireService.updateQuestionnaire(id, dto);
    }

    @PutMapping("/{id}/languages")
    public ResponseEntity<QuestionnaireResponseDto> updateLanguages(@PathVariable Long id,
                                                                    @RequestBody List<String> languages) {
        return questionnaireService.updateLanguages(id, languages);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        return questionnaireService.deleteQuestionnaire(id);
    }
}

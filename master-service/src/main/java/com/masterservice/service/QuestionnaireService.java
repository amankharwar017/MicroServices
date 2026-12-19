package com.masterservice.service;

import com.masterservice.dto.QuestionnaireRequestDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.DuplicateResourceException;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.QuestionnaireRepository;
import com.masterservice.util.FeedbackUtil;
import com.masterservice.validator.FeedbackValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QuestionnaireService {

    private final QuestionnaireRepository questionnaireRepository;
    private final FeedbackValidator feedbackValidator;

    @Transactional
    public ResponseEntity<QuestionnaireResponseDto> createQuestionnaire(QuestionnaireRequestDto dto) {
        if (questionnaireRepository.existsByQuestionnaireCode(dto.getQuestionnaireCode())) {
            throw new DuplicateResourceException("Questionnaire code already exists: " + dto.getQuestionnaireCode());
        }

        Questionnaire questionnaire = new Questionnaire();
        BeanUtils.copyProperties(dto, questionnaire);
        questionnaire.setStatus(dto.getStatus() != null ? dto.getStatus().toUpperCase() : FeedbackUtil.statusActive());
        questionnaire.setResponseMode(dto.getResponseMode() != null ? dto.getResponseMode().toUpperCase() : "ALL_QUESTIONS");

        feedbackValidator.validateQuestionnaire(questionnaire);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(questionnaireRepository.save(questionnaire)));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<List<QuestionnaireResponseDto>> getAllQuestionnaires() {
        return ResponseEntity.ok(questionnaireRepository.findAll().stream()
                .map(this::toDto)
                .toList());
    }

    @Transactional(readOnly = true)
    public ResponseEntity<QuestionnaireResponseDto> getQuestionnaireById(Long id) {
        return ResponseEntity.ok(toDto(findById(id)));
    }

    @Transactional
    public ResponseEntity<QuestionnaireResponseDto> updateQuestionnaire(Long id, QuestionnaireRequestDto dto) {
        Questionnaire existing = findById(id);
        if (!existing.getQuestionnaireCode().equals(dto.getQuestionnaireCode())
                && questionnaireRepository.existsByQuestionnaireCode(dto.getQuestionnaireCode())) {
            throw new DuplicateResourceException("Questionnaire code already exists: " + dto.getQuestionnaireCode());
        }

        BeanUtils.copyProperties(dto, existing, "id", "createdAt", "updatedAt", "sections");
        if (dto.getStatus() != null) {
            existing.setStatus(dto.getStatus().toUpperCase());
        }
        if (dto.getResponseMode() != null) {
            existing.setResponseMode(dto.getResponseMode().toUpperCase());
        }

        feedbackValidator.validateQuestionnaire(existing);
        return ResponseEntity.ok(toDto(questionnaireRepository.save(existing)));
    }

    @Transactional
    public ResponseEntity<QuestionnaireResponseDto> updateLanguages(Long id, List<String> languages) {
        Questionnaire existing = findById(id);
        existing.setLanguages(languages);
        feedbackValidator.validateQuestionnaire(existing);
        return ResponseEntity.ok(toDto(questionnaireRepository.save(existing)));
    }

    @Transactional
    public ResponseEntity<Void> deleteQuestionnaire(Long id) {
        Questionnaire existing = findById(id);
        questionnaireRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    public Questionnaire findById(Long id) {
        return questionnaireRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Questionnaire not found with id: " + id));
    }

    private QuestionnaireResponseDto toDto(Questionnaire q) {
        QuestionnaireResponseDto dto = QuestionnaireResponseDto.builder().build();
        BeanUtils.copyProperties(q, dto);
        return dto;
    }
}

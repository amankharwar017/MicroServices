package com.masterservice.service;

import com.masterservice.dto.QuestionnaireRequestDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionnaireCodeAlreadyExistsException;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.repository.QuestionnaireRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class QuestionnaireService {

    private final QuestionnaireRepository questionnaireRepository;

    private String validateResponseMode(String responseMode) {
        if (responseMode == null || responseMode.isBlank()) {
            return "STEP_BY_STEP";
        }
        String mode = responseMode.trim().toUpperCase(Locale.ROOT);
        if (!List.of("STEP_BY_STEP", "ALL_QUESTIONS", "SECTION_WISE").contains(mode)) {
            throw new QuestionHierarchyException("Invalid response mode: " + responseMode);
        }
        return mode;
    }

    public QuestionnaireResponseDto createQuestionnaire(QuestionnaireRequestDto request) {
        if (questionnaireRepository.existsByQuestionnaireCode(request.getQuestionnaireCode())) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
        request.setResponseMode(validateResponseMode(request.getResponseMode()));
        Questionnaire questionnaire = new Questionnaire();
        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setCreatedAt(LocalDateTime.now());
        Questionnaire savedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(savedQuestionnaire, response);

        return response;
    }

    public List<QuestionnaireResponseDto> getAllQuestionnaires() {
        return questionnaireRepository.findAll().stream().map(questionnaire -> {
            QuestionnaireResponseDto response = new QuestionnaireResponseDto();
            BeanUtils.copyProperties(questionnaire, response);
            return response;
        }).toList();
    }

    public QuestionnaireResponseDto getQuestionnaireById(Long id) {
        Questionnaire questionnaire = questionnaireRepository.findById(id)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(questionnaire, response);
        return response;
    }

    public QuestionnaireResponseDto updateQuestionnaire(Long id, QuestionnaireRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(id)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        if (questionnaireRepository.existsByQuestionnaireCodeAndIdNot(request.getQuestionnaireCode(), id)) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
        if (request.getResponseMode() != null && !request.getResponseMode().isBlank()) {
            request.setResponseMode(validateResponseMode(request.getResponseMode()));
        }
        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setUpdatedAt(LocalDateTime.now());
        Questionnaire updatedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponseDto response = new QuestionnaireResponseDto();
        BeanUtils.copyProperties(updatedQuestionnaire, response);

        return response;
    }

    public void deleteQuestionnaire(Long id) {
        Questionnaire questionnaire = questionnaireRepository.findById(id)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        questionnaireRepository.delete(questionnaire);
    }
}

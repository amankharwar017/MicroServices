package com.masterservice.service;

import com.masterservice.dto.QuestionnaireLanguageRequestDto;
import com.masterservice.dto.QuestionnaireLanguageResponseDto;
import com.masterservice.entity.Questionnaire;
import com.masterservice.entity.QuestionnaireLanguage;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.repository.QuestionnaireLanguageRepository;
import com.masterservice.repository.QuestionnaireRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class QuestionnaireLanguageService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;

    public QuestionnaireLanguageResponseDto addQuestionnaireLanguage(Long questionnaireId, QuestionnaireLanguageRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(questionnaireId)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        if (request.getLanguageCode() == null || request.getLanguageCode().isBlank()) {
            throw new QuestionHierarchyException("Language code is required");
        }
        request.setLanguageCode(request.getLanguageCode().trim().toLowerCase(Locale.ROOT));
        if (questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(questionnaireId, request.getLanguageCode())) {
            throw new QuestionHierarchyException("Language already configured for this questionnaire");
        }
        if (request.isDefaultLanguage()) {
            questionnaireLanguageRepository.findByQuestionnaire_IdAndDefaultLanguageTrue(questionnaireId)
                    .ifPresent(existingDefault -> {
                        existingDefault.setDefaultLanguage(false);
                        questionnaireLanguageRepository.save(existingDefault);
                    });
        }
        QuestionnaireLanguage language = new QuestionnaireLanguage();
        BeanUtils.copyProperties(request, language);
        language.setQuestionnaire(questionnaire);
        QuestionnaireLanguage savedLanguage = questionnaireLanguageRepository.save(language);
        QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
        BeanUtils.copyProperties(savedLanguage, response);
        response.setQuestionnaireId(questionnaireId);

        return response;
    }

    public List<QuestionnaireLanguageResponseDto> getQuestionnaireLanguages(Long questionnaireId) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        return questionnaireLanguageRepository.findByQuestionnaire_Id(questionnaireId)
                .stream()
                .map(language -> {
                    QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
                    BeanUtils.copyProperties(language, response);
                    response.setQuestionnaireId(questionnaireId);
                    return response;
                }).toList();
    }

    public QuestionnaireLanguageResponseDto updateQuestionnaireLanguage(Long languageId, QuestionnaireLanguageRequestDto request) {
        QuestionnaireLanguage language = questionnaireLanguageRepository.findById(languageId)
                .orElseThrow(() -> new QuestionHierarchyException("Questionnaire language not found"));
        if (request.getLanguageCode() == null || request.getLanguageCode().isBlank()) {
            throw new QuestionHierarchyException("Language code is required");
        }
        request.setLanguageCode(request.getLanguageCode().trim().toLowerCase(Locale.ROOT));
        if (!language.getLanguageCode().equalsIgnoreCase(request.getLanguageCode())
                && questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                language.getQuestionnaire().getId(), request.getLanguageCode())) {
            throw new QuestionHierarchyException("Language already configured for this questionnaire");
        }
        if (request.isDefaultLanguage()) {
            questionnaireLanguageRepository
                    .findByQuestionnaire_IdAndDefaultLanguageTrue(language.getQuestionnaire().getId())
                    .filter(existing -> !existing.getId().equals(languageId))
                    .ifPresent(existing -> {
                        existing.setDefaultLanguage(false);
                        questionnaireLanguageRepository.save(existing);
                    });
        }
        BeanUtils.copyProperties(request, language);
        QuestionnaireLanguage updatedLanguage = questionnaireLanguageRepository.save(language);
        QuestionnaireLanguageResponseDto response = new QuestionnaireLanguageResponseDto();
        BeanUtils.copyProperties(updatedLanguage, response);
        response.setQuestionnaireId(updatedLanguage.getQuestionnaire().getId());

        return response;
    }

    public void deleteQuestionnaireLanguage(Long languageId) {
        QuestionnaireLanguage language = questionnaireLanguageRepository.findById(languageId)
                .orElseThrow(() -> new QuestionHierarchyException("Questionnaire language not found"));
        if (language.isDefaultLanguage()) {
            throw new QuestionHierarchyException("Default language cannot be deleted");
        }
        questionnaireLanguageRepository.delete(language);
    }
}

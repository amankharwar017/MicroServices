package com.masterservice.service;

import com.masterservice.dto.QuestionTranslationRequestDto;
import com.masterservice.dto.QuestionTranslationResponseDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionTranslation;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionNotFoundException;
import com.masterservice.repository.QuestionRepository;
import com.masterservice.repository.QuestionTranslationRepository;
import com.masterservice.repository.QuestionnaireLanguageRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class QuestionTranslationService {

    private final QuestionRepository questionRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;
    private final QuestionTranslationRepository questionTranslationRepository;

    public QuestionTranslationResponseDto addQuestionTranslation(Long questionId, QuestionTranslationRequestDto request) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(question.getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (questionTranslationRepository.existsByQuestion_IdAndLanguageCode(questionId, languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this question and language");
        }
        if (request.getQuestionText() == null || request.getQuestionText().isBlank()) {
            throw new QuestionHierarchyException("Translated question text is required");
        }
        QuestionTranslation translation = new QuestionTranslation();
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        translation.setQuestion(question);
        QuestionTranslation saved = questionTranslationRepository.save(translation);
        QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(questionId);

        return response;
    }

    public List<QuestionTranslationResponseDto> getQuestionTranslations(Long questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new QuestionNotFoundException("Question not found");
        }
        return questionTranslationRepository.findByQuestion_Id(questionId)
                .stream()
                .map(translation -> {
                    QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
                    BeanUtils.copyProperties(translation, response);
                    response.setQuestionId(questionId);
                    return response;
                }).toList();
    }

    public QuestionTranslationResponseDto updateQuestionTranslation(Long translationId, QuestionTranslationRequestDto request) {
        QuestionTranslation translation = questionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Question translation not found"));

        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (!translation.getLanguageCode().equalsIgnoreCase(languageCode)
                && questionTranslationRepository.existsByQuestion_IdAndLanguageCode(translation.getQuestion().getId(), languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this question and language");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(translation.getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (request.getQuestionText() == null || request.getQuestionText().isBlank()) {
            throw new QuestionHierarchyException("Translated question text is required");
        }
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        QuestionTranslation updated = questionTranslationRepository.save(translation);
        QuestionTranslationResponseDto response = new QuestionTranslationResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setQuestionId(updated.getQuestion().getId());

        return response;
    }

    public void deleteQuestionTranslation(Long translationId) {
        QuestionTranslation translation = questionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Question translation not found"));
        questionTranslationRepository.delete(translation);
    }
}

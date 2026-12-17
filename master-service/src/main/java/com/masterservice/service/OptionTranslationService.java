package com.masterservice.service;

import com.masterservice.dto.OptionTranslationRequestDto;
import com.masterservice.dto.OptionTranslationResponseDto;
import com.masterservice.entity.OptionTranslation;
import com.masterservice.entity.QuestionOption;
import com.masterservice.exception.QuestionHierarchyException;
import com.masterservice.exception.QuestionOptionNotFoundException;
import com.masterservice.repository.OptionTranslationRepository;
import com.masterservice.repository.QuestionOptionRepository;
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
public class OptionTranslationService {

    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionnaireLanguageRepository questionnaireLanguageRepository;
    private final OptionTranslationRepository optionTranslationRepository;

    public OptionTranslationResponseDto addOptionTranslation(Long optionId, OptionTranslationRequestDto request) {
        QuestionOption option = questionOptionRepository.findById(optionId)
                .orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (request.getOptionLabel() == null || request.getOptionLabel().isBlank()) {
            throw new QuestionHierarchyException("Translated option label is required");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                option.getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        if (optionTranslationRepository.existsByQuestionOption_IdAndLanguageCode(optionId, languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this option and language");
        }
        OptionTranslation translation = new OptionTranslation();
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        translation.setQuestionOption(option);
        OptionTranslation saved = optionTranslationRepository.save(translation);
        OptionTranslationResponseDto response = new OptionTranslationResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setOptionId(optionId);

        return response;
    }

    public List<OptionTranslationResponseDto> getOptionTranslations(Long optionId) {
        if (!questionOptionRepository.existsById(optionId)) {
            throw new QuestionOptionNotFoundException("Question option not found");
        }
        return optionTranslationRepository.findByQuestionOption_Id(optionId)
                .stream().map(translation -> {
                    OptionTranslationResponseDto response = new OptionTranslationResponseDto();
                    BeanUtils.copyProperties(translation, response);
                    response.setOptionId(optionId);
                    return response;
                }).toList();
    }

    public OptionTranslationResponseDto updateOptionTranslation(Long translationId, OptionTranslationRequestDto request) {
        OptionTranslation translation = optionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Option translation not found"));
        String languageCode = request.getLanguageCode().trim().toLowerCase(Locale.ROOT);
        if (request.getOptionLabel() == null || request.getOptionLabel().isBlank()) {
            throw new QuestionHierarchyException("Translated option label is required");
        }
        if (!translation.getLanguageCode().equalsIgnoreCase(languageCode)
                && optionTranslationRepository.existsByQuestionOption_IdAndLanguageCode(translation.getQuestionOption().getId(), languageCode)) {
            throw new QuestionHierarchyException("Translation already exists for this option and language");
        }
        if (!questionnaireLanguageRepository.existsByQuestionnaire_IdAndLanguageCode(
                translation.getQuestionOption().getQuestion().getQuestionnaire().getId(), languageCode)) {
            throw new QuestionHierarchyException("Language is not configured for this questionnaire");
        }
        BeanUtils.copyProperties(request, translation);
        translation.setLanguageCode(languageCode);
        OptionTranslation updated = optionTranslationRepository.save(translation);
        OptionTranslationResponseDto response = new OptionTranslationResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setOptionId(updated.getQuestionOption().getId());
        return response;
    }

    public void deleteOptionTranslation(Long translationId) {
        OptionTranslation translation = optionTranslationRepository.findById(translationId)
                .orElseThrow(() -> new QuestionHierarchyException("Option translation not found"));
        optionTranslationRepository.delete(translation);
    }
}

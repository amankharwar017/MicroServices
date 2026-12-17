package com.masterservice.controller;

import com.masterservice.dto.OptionTranslationRequestDto;
import com.masterservice.dto.OptionTranslationResponseDto;
import com.masterservice.dto.QuestionConditionRequestDto;
import com.masterservice.dto.QuestionConditionResponseDto;
import com.masterservice.dto.QuestionOptionRequestDto;
import com.masterservice.dto.QuestionOptionResponseDto;
import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.dto.QuestionTranslationRequestDto;
import com.masterservice.dto.QuestionTranslationResponseDto;
import com.masterservice.dto.QuestionnaireLanguageRequestDto;
import com.masterservice.dto.QuestionnaireLanguageResponseDto;
import com.masterservice.dto.QuestionnaireRequestDto;
import com.masterservice.dto.QuestionnaireResponseDto;
import com.masterservice.dto.SectionRequestDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.service.OptionTranslationService;
import com.masterservice.service.QuestionConditionService;
import com.masterservice.service.QuestionOptionService;
import com.masterservice.service.QuestionService;
import com.masterservice.service.QuestionTranslationService;
import com.masterservice.service.QuestionnaireLanguageService;
import com.masterservice.service.QuestionnaireService;
import com.masterservice.service.SectionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/feedback/questionnaire")
@RequiredArgsConstructor
public class AdminFeedbackController {

    private final QuestionnaireService questionnaireService;
    private final SectionService sectionService;
    private final QuestionService questionService;
    private final QuestionOptionService questionOptionService;
    private final QuestionConditionService questionConditionService;
    private final QuestionnaireLanguageService questionnaireLanguageService;
    private final QuestionTranslationService questionTranslationService;
    private final OptionTranslationService optionTranslationService;

    // Create Questionnaire
    @PostMapping
    public ResponseEntity<QuestionnaireResponseDto> createQuestionnaire(
            @RequestBody QuestionnaireRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(questionnaireService.createQuestionnaire(request));
    }

    // Get All Questionnaires
    @GetMapping
    public ResponseEntity<List<QuestionnaireResponseDto>> getAllQuestionnaires() {
        return ResponseEntity.ok(questionnaireService.getAllQuestionnaires());
    }

    // Get Questionnaire By ID
    @GetMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> getQuestionnaireById(
            @PathVariable Long id) {
        return ResponseEntity.ok(questionnaireService.getQuestionnaireById(id));
    }

    // Update Questionnaire
    @PutMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> updateQuestionnaire(
            @PathVariable Long id,
            @RequestBody QuestionnaireRequestDto request) {
        return ResponseEntity.ok(questionnaireService.updateQuestionnaire(id, request));
    }

    // Delete Questionnaire
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestionnaire(@PathVariable Long id) {
        questionnaireService.deleteQuestionnaire(id);
        return ResponseEntity.noContent().build();
    }


    @GetMapping("/{questionnaireId}/questions")
    public ResponseEntity<List<QuestionResponseDto>> getQuestionsByQuestionnaire(@PathVariable Long questionnaireId) {
        return ResponseEntity.ok(questionService.getQuestionsByQuestionnaire(questionnaireId));
    }

    @PostMapping("/{questionnaireId}/questions")
    public ResponseEntity<QuestionResponseDto> createQuestion(@PathVariable Long questionnaireId, @RequestBody QuestionRequestDto request) {
        request.setQuestionnaireId(questionnaireId);
        return ResponseEntity.status(HttpStatus.CREATED).body(questionService.createQuestion(request));
    }

    @PutMapping("/questions/{id}")
    public ResponseEntity<QuestionResponseDto> updateQuestion(@PathVariable Long id, @RequestBody QuestionRequestDto request) {
        return ResponseEntity.ok(questionService.updateQuestion(id, request));
    }

    @PostMapping("/questions/{questionId}/options")
    public ResponseEntity<QuestionOptionResponseDto> createQuestionOption(@PathVariable Long questionId, @RequestBody QuestionOptionRequestDto request) {
        request.setQuestionId(questionId);
        return ResponseEntity.status(HttpStatus.CREATED).body(questionOptionService.createQuestionOption(request));
    }

    @GetMapping("/questions/{questionId}/options")
    public ResponseEntity<List<QuestionOptionResponseDto>> getQuestionOptions(@PathVariable Long questionId) {
        return ResponseEntity.ok(questionOptionService.getQuestionOptions(questionId));
    }

    @PutMapping("/questions/options/{id}")
    public ResponseEntity<QuestionOptionResponseDto> updateQuestionOption(@PathVariable Long id, @RequestBody QuestionOptionRequestDto request) {
        return ResponseEntity.ok(questionOptionService.updateQuestionOption(id, request));
    }

    @DeleteMapping("/questions/options/{id}")
    public ResponseEntity<Void> deleteQuestionOption(@PathVariable Long id) {
        questionOptionService.deleteQuestionOption(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) {
        questionService.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }


    @PostMapping("/{questionnaireId}/sections")
    public ResponseEntity<SectionResponseDto> createSection(@PathVariable Long questionnaireId, @RequestBody SectionRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionService.createSection(questionnaireId, request));
    }

    @GetMapping("/{questionnaireId}/sections")
    public ResponseEntity<List<SectionResponseDto>> getSectionsByQuestionnaire(@PathVariable Long questionnaireId) {
        return ResponseEntity.ok(sectionService.getSectionsByQuestionnaire(questionnaireId));
    }

    @PutMapping("/sections/{sectionId}")
    public ResponseEntity<SectionResponseDto> updateSection(@PathVariable Long sectionId, @RequestBody SectionRequestDto request) {
        return ResponseEntity.ok(sectionService.updateSection(sectionId, request));
    }

    @DeleteMapping("/sections/{sectionId}")
    public ResponseEntity<Void> deleteSection(@PathVariable Long sectionId) {
        sectionService.deleteSection(sectionId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{questionnaireId}/questions/order")
    public ResponseEntity<Void> reorderQuestions(@PathVariable Long questionnaireId, @RequestBody List<QuestionOrderRequestDto> requests) {
        questionService.reorderQuestions(questionnaireId, requests);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/questions/conditions")
    public ResponseEntity<QuestionConditionResponseDto> createQuestionCondition(@RequestBody QuestionConditionRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questionConditionService.createQuestionCondition(request));
    }

    @GetMapping("/questions/{questionId}/conditions")
    public ResponseEntity<List<QuestionConditionResponseDto>> getQuestionConditions(@PathVariable Long questionId) {
        return ResponseEntity.ok(questionConditionService.getQuestionConditions(questionId));
    }

    @PutMapping("/questions/conditions/update/{conditionId}")
    public ResponseEntity<QuestionConditionResponseDto> updateQuestionCondition(@PathVariable Long conditionId, @RequestBody QuestionConditionRequestDto request) {
        return ResponseEntity.ok(questionConditionService.updateQuestionCondition(conditionId, request));
    }

    @DeleteMapping("/questions/conditions/delete/{conditionId}")
    public ResponseEntity<Void> deleteQuestionConditionById(@PathVariable Long conditionId) {
        questionConditionService.deleteQuestionCondition(conditionId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionnaireId}/languages")
    public ResponseEntity<QuestionnaireLanguageResponseDto> addQuestionnaireLanguage(@PathVariable Long questionnaireId,@RequestBody QuestionnaireLanguageRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questionnaireLanguageService.addQuestionnaireLanguage(questionnaireId, request));
    }

    @GetMapping("/languages/{questionnaireId}")
    public ResponseEntity<List<QuestionnaireLanguageResponseDto>> getQuestionnaireLanguages(@PathVariable Long questionnaireId) {
        return ResponseEntity.ok(questionnaireLanguageService.getQuestionnaireLanguages(questionnaireId));
    }

    @PutMapping("/languages/update/{languageId}")
    public ResponseEntity<QuestionnaireLanguageResponseDto> updateQuestionnaireLanguage(@PathVariable Long languageId, @RequestBody QuestionnaireLanguageRequestDto request) {
        return ResponseEntity.ok(questionnaireLanguageService.updateQuestionnaireLanguage(languageId, request));
    }

    @DeleteMapping("/languages/delete/{languageId}")
    public ResponseEntity<String> deleteQuestionnaireLanguage(@PathVariable Long languageId) {
        questionnaireLanguageService.deleteQuestionnaireLanguage(languageId);
        return ResponseEntity.ok("Questionnaire language deleted successfully");
    }

    @PostMapping("/questions/translations/{questionId}")
    public ResponseEntity<QuestionTranslationResponseDto> addQuestionTranslation(@PathVariable Long questionId, @RequestBody QuestionTranslationRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questionTranslationService.addQuestionTranslation(questionId, request));
    }

    @GetMapping("/questions/translations/{questionId}")
    public ResponseEntity<List<QuestionTranslationResponseDto>> getQuestionTranslations(@PathVariable Long questionId) {
        return ResponseEntity.ok(questionTranslationService.getQuestionTranslations(questionId));
    }

    @PutMapping("/questions/translations/update/{translationId}")
    public ResponseEntity<QuestionTranslationResponseDto> updateQuestionTranslation(@PathVariable Long translationId, @RequestBody QuestionTranslationRequestDto request) {
        return ResponseEntity.ok(questionTranslationService.updateQuestionTranslation(translationId, request));
    }

    @DeleteMapping("/questions/translations/delete/{translationId}")
    public ResponseEntity<String> deleteQuestionTranslation(@PathVariable Long translationId) {
        questionTranslationService.deleteQuestionTranslation(translationId);
        return ResponseEntity.ok("Question translation deleted successfully");
    }

    @PostMapping("/questions/options/translations/{optionId}")
    public ResponseEntity<OptionTranslationResponseDto> addOptionTranslation(@PathVariable Long optionId, @RequestBody OptionTranslationRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(optionTranslationService.addOptionTranslation(optionId, request));
    }

    @GetMapping("/questions/options/translations/{optionId}")
    public ResponseEntity<List<OptionTranslationResponseDto>> getOptionTranslations(@PathVariable Long optionId) {
        return ResponseEntity.ok(optionTranslationService.getOptionTranslations(optionId));
    }

    @PutMapping("/questions/options/translations/update/{translationId}")
    public ResponseEntity<OptionTranslationResponseDto> updateOptionTranslation(@PathVariable Long translationId, @RequestBody OptionTranslationRequestDto request) {
        return ResponseEntity.ok(optionTranslationService.updateOptionTranslation(translationId, request));
    }

    @DeleteMapping("/questions/options/translations/delete/{translationId}")
    public ResponseEntity<String> deleteOptionTranslation(@PathVariable Long translationId) {
        optionTranslationService.deleteOptionTranslation(translationId);
        return ResponseEntity.ok("Option translation deleted successfully");
    }

    @GetMapping("/questions/translations/questionnaire/{questionnaireId}")
    public ResponseEntity<List<QuestionResponseDto>> getQuestionsByQuestionnaireAndLanguage(@PathVariable Long questionnaireId, @RequestParam String languageCode) {
        return ResponseEntity.ok(questionService.getQuestionsByQuestionnaireAndLanguage(questionnaireId, languageCode));
    }
}
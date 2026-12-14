package com.masterservice.feedback.controller;

import com.masterservice.feedback.dto.QuestionOptionRequestDto;
import com.masterservice.feedback.dto.QuestionOptionResponseDto;
import com.masterservice.feedback.dto.QuestionRequestDto;
import com.masterservice.feedback.dto.QuestionResponseDto;
import com.masterservice.feedback.dto.QuestionnaireRequestDto;
import com.masterservice.feedback.dto.QuestionnaireResponseDto;
import com.masterservice.feedback.service.AdminFeedbackService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/feedback/questionnaire")
@RequiredArgsConstructor
public class QuestionnaireController {

    private final AdminFeedbackService adminFeedbackService;

    // Create Questionnaire
    @PostMapping
    public ResponseEntity<QuestionnaireResponseDto> createQuestionnaire(
            @RequestBody QuestionnaireRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminFeedbackService.createQuestionnaire(request));
    }

    // Get All Questionnaires
    @GetMapping
    public ResponseEntity<List<QuestionnaireResponseDto>> getAllQuestionnaires() {
        return ResponseEntity.ok(adminFeedbackService.getAllQuestionnaires());
    }

    // Get Questionnaire By ID
    @GetMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> getQuestionnaireById(
            @PathVariable Long id) {
        return ResponseEntity.ok(adminFeedbackService.getQuestionnaireById(id));
    }

    // Update Questionnaire
    @PutMapping("/{id}")
    public ResponseEntity<QuestionnaireResponseDto> updateQuestionnaire(
            @PathVariable Long id,
            @RequestBody QuestionnaireRequestDto request) {
        return ResponseEntity.ok(adminFeedbackService.updateQuestionnaire(id, request));
    }

    // Delete Questionnaire
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestionnaire(@PathVariable Long id) {
        adminFeedbackService.deleteQuestionnaire(id);
        return ResponseEntity.noContent().build();
    }


    @GetMapping("/{questionnaireId}/questions")
    public ResponseEntity<List<QuestionResponseDto>> getQuestionsByQuestionnaire(@PathVariable Long questionnaireId) {
        return ResponseEntity.ok(adminFeedbackService.getQuestionsByQuestionnaire(questionnaireId));
    }

    @PostMapping("/{questionnaireId}/questions")
    public ResponseEntity<QuestionResponseDto> createQuestion(@PathVariable Long questionnaireId, @RequestBody QuestionRequestDto request) {
        request.setQuestionnaireId(questionnaireId);
        return ResponseEntity.status(HttpStatus.CREATED).body(adminFeedbackService.createQuestion(request));
    }

    @PutMapping("/questions/{id}")
    public ResponseEntity<QuestionResponseDto> updateQuestion(@PathVariable Long id, @RequestBody QuestionRequestDto request) {
        return ResponseEntity.ok(adminFeedbackService.updateQuestion(id, request));
    }

    @PostMapping("/questions/{questionId}/options")
    public ResponseEntity<QuestionOptionResponseDto> createQuestionOption(@PathVariable Long questionId, @RequestBody QuestionOptionRequestDto request) {
        request.setQuestionId(questionId);
        return ResponseEntity.status(HttpStatus.CREATED).body(adminFeedbackService.createQuestionOption(request));
    }

    @GetMapping("/questions/{questionId}/options")
    public ResponseEntity<List<QuestionOptionResponseDto>> getQuestionOptions(@PathVariable Long questionId) {
        return ResponseEntity.ok(adminFeedbackService.getQuestionOptions(questionId));
    }

    @PutMapping("/questions/options/{id}")
    public ResponseEntity<QuestionOptionResponseDto> updateQuestionOption(@PathVariable Long id, @RequestBody QuestionOptionRequestDto request) {
        return ResponseEntity.ok(adminFeedbackService.updateQuestionOption(id, request));
    }

    @DeleteMapping("/questions/options/{id}")
    public ResponseEntity<Void> deleteQuestionOption(@PathVariable Long id) {
        adminFeedbackService.deleteQuestionOption(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) {
        adminFeedbackService.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }
}
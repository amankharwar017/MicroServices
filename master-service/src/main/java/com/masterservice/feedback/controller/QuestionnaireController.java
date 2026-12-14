package com.masterservice.feedback.controller;

import com.masterservice.feedback.dto.QuestionnaireRequest;
import com.masterservice.feedback.dto.QuestionnaireResponse;
import com.masterservice.feedback.service.FeedbackService;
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

    private final FeedbackService feedbackService;

    // Create Questionnaire
    @PostMapping
    public ResponseEntity<QuestionnaireResponse> createQuestionnaire(
            @RequestBody QuestionnaireRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feedbackService.createQuestionnaire(request));
    }

    // Get All Questionnaires
    @GetMapping
    public ResponseEntity<List<QuestionnaireResponse>> getAllQuestionnaires() {
        return ResponseEntity.ok(feedbackService.getAllQuestionnaires());
    }

    // Get Questionnaire By ID
    @GetMapping("/{id}")
    public ResponseEntity<QuestionnaireResponse> getQuestionnaireById(
            @PathVariable Long id) {
        return ResponseEntity.ok(feedbackService.getQuestionnaireById(id));
    }

    // Update Questionnaire
    @PutMapping("/{id}")
    public ResponseEntity<QuestionnaireResponse> updateQuestionnaire(
            @PathVariable Long id,
            @RequestBody QuestionnaireRequest request) {
        return ResponseEntity.ok(feedbackService.updateQuestionnaire(id, request));
    }

    // Delete Questionnaire
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestionnaire(@PathVariable Long id) {
        feedbackService.deleteQuestionnaire(id);
        return ResponseEntity.noContent().build();
    }
}
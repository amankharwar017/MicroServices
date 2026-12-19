package com.masterservice.controller;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.service.QuestionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/questions")
@RequiredArgsConstructor
public class QuestionController {

    private final QuestionService questionService;

    @PostMapping
    public ResponseEntity<QuestionResponseDto> create(@Valid @RequestBody QuestionRequestDto dto) {
        return questionService.createQuestion(dto);
    }

    @GetMapping("/section/{sectionId}")
    public ResponseEntity<List<QuestionResponseDto>> getBySection(@PathVariable Long sectionId) {
        return questionService.getQuestionsBySectionResponse(sectionId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionResponseDto> getById(@PathVariable Long id) {
        return questionService.getQuestionById(id);
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuestionResponseDto> update(@PathVariable Long id,
                                                      @Valid @RequestBody QuestionRequestDto dto) {
        return questionService.updateQuestion(id, dto);
    }

    @PutMapping("/reorder")
    public ResponseEntity<Void> reorder(@Valid @RequestBody List<QuestionOrderRequestDto> orders) {
        return questionService.reorderQuestions(orders);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        return questionService.deleteQuestion(id);
    }
}

package com.studentgrade;

import jakarta.validation.constraints.*;

public class Student {
    private Long id;

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Subject is required")
    private String subject;

    @NotNull(message = "Grade is required")
    @Min(value = 0, message = "Grade must be >= 0")
    @Max(value = 100, message = "Grade must be <= 100")
    private Double grade;

    public Student() {}

    public Student(Long id, String name, String subject, Double grade) {
        this.id = id;
        this.name = name;
        this.subject = subject;
        this.grade = grade;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public Double getGrade() { return grade; }
    public void setGrade(Double grade) { this.grade = grade; }

    public String getLetterGrade() {
        if (grade >= 90) return "A";
        else if (grade >= 80) return "B";
        else if (grade >= 70) return "C";
        else if (grade >= 60) return "D";
        else return "F";
    }
}

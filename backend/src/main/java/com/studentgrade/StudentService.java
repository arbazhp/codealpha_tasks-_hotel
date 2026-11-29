package com.studentgrade;

import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
public class StudentService {

    // Using ArrayList as required by the task
    private final ArrayList<Student> students = new ArrayList<>();
    private final AtomicLong idCounter = new AtomicLong(1);

    public List<Student> getAllStudents() {
        return new ArrayList<>(students);
    }

    public Student addStudent(Student student) {
        student.setId(idCounter.getAndIncrement());
        students.add(student);
        return student;
    }

    public Optional<Student> updateStudent(Long id, Student updated) {
        for (int i = 0; i < students.size(); i++) {
            if (students.get(i).getId().equals(id)) {
                updated.setId(id);
                students.set(i, updated);
                return Optional.of(updated);
            }
        }
        return Optional.empty();
    }

    public boolean deleteStudent(Long id) {
        return students.removeIf(s -> s.getId().equals(id));
    }

    public SummaryReport getSummaryReport() {
        SummaryReport report = new SummaryReport();

        if (students.isEmpty()) {
            report.setTotalStudents(0);
            report.setAverage(0);
            report.setHighest(0);
            report.setLowest(0);
            report.setGradeDistribution(Map.of("A", 0L, "B", 0L, "C", 0L, "D", 0L, "F", 0L));
            return report;
        }

        // Calculate stats using ArrayList operations
        double sum = 0;
        double highest = Double.MIN_VALUE;
        double lowest = Double.MAX_VALUE;
        Student topStudent = students.get(0);

        for (Student s : students) {
            sum += s.getGrade();
            if (s.getGrade() > highest) {
                highest = s.getGrade();
                topStudent = s;
            }
            if (s.getGrade() < lowest) {
                lowest = s.getGrade();
            }
        }

        double average = sum / students.size();

        // Grade distribution
        Map<String, Long> distribution = students.stream()
                .collect(Collectors.groupingBy(Student::getLetterGrade, Collectors.counting()));

        // Ensure all letter grades are present
        for (String letter : new String[]{"A", "B", "C", "D", "F"}) {
            distribution.putIfAbsent(letter, 0L);
        }

        report.setTotalStudents(students.size());
        report.setAverage(Math.round(average * 100.0) / 100.0);
        report.setHighest(highest);
        report.setLowest(lowest);
        report.setGradeDistribution(distribution);
        report.setTopStudentName(topStudent.getName());
        report.setTopStudentGrade(topStudent.getGrade());

        return report;
    }
}

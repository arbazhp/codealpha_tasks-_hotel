# Aurelia Grand — Java Hotel Reservation System

Pure Java SE implementation using **OOP** (`Room` -> `StandardRoom`, `DeluxeRoom`, `SuiteRoom`, `Reservation`, `Payment`, `HotelReservationSystem`) and **File I/O** (`rooms.csv`, `reservations.csv`, `availability_report.txt`, and `receipt_<ID>.txt`).

## Compile & Run (JDK 26 / Java 17+)

From the `java/` directory:

```bash
cd java
mkdir -p out
javac -d out $(find src -name "*.java")

# Run Web Portal on http://127.0.0.1:8080
java -cp out com.aurelia.hotel.Main --web 8080

# Run interactive menu CLI
java -cp out com.aurelia.hotel.Main

# Run automated walkthrough demo
java -cp out com.aurelia.hotel.Main --demo

# Run automated test suite
java -cp out com.aurelia.hotel.test.HotelSystemTest
```

# Apartment Inspection App

A production-quality cross-platform mobile application (Android + iOS) for conducting apartment and unit inspections. Built with React Native and Expo, featuring offline-first operation, bilingual support (English and Brazilian Portuguese), and professional PDF report generation.

## Features

- **Complex Management**: Create and manage apartment complexes with multiple units
- **Template System**: Define reusable inspection templates with customizable areas and items
- **Guided Inspection Flow**: Step-by-step photo capture with condition rating for each item
- **Dual Inspection Types**: Support for Entry (move-in) and Exit (move-out) inspections
- **Comparative Reports**: Side-by-side comparison of entry vs exit conditions
- **Professional PDF Reports**: Print-ready reports with photos, conditions, and signature lines
- **Bilingual Support**: Full UI and report language support for English and Portuguese (Brazil)
- **Offline-First**: All data stored locally using SQLite - no internet required

## Tech Stack

- **Framework**: React Native with Expo (SDK 52)
- **Navigation**: @react-navigation/native with stack and tab navigators
- **Database**: SQLite via expo-sqlite with migration support
- **Camera**: expo-camera for photo capture
- **PDF Generation**: HTML-to-PDF using expo-print + expo-sharing
- **i18n**: i18next + react-i18next
- **State Management**: React Context + hooks

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── ui/             # Button, Card, Input, etc.
├── context/            # React Context providers
├── db/                 # Database layer
│   ├── database.ts     # SQLite connection
│   ├── migrations.ts   # Schema migrations
│   └── repositories/   # Data access layer
├── hooks/              # Custom React hooks
├── i18n/               # Internationalization
│   └── locales/        # en.json, pt-BR.json
├── navigation/         # Navigation configuration
├── screens/            # Screen components
│   ├── complexes/      # Complex/Unit screens
│   ├── inspection/     # Inspection flow screens
│   ├── register/       # Setup/registration screens
│   └── settings/       # Settings screen
├── services/           # Business logic services
│   ├── pdfService.ts   # PDF generation
│   ├── photoService.ts # Photo management
│   └── settingsService.ts
├── types/              # TypeScript definitions
└── utils/              # Utility functions
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- For iOS development: macOS with Xcode
- For Android development: Android Studio with emulator or physical device

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd apartment-inspection-app
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npx expo start
```

4. Run on your device/emulator:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app on physical device

### Building for Production

For iOS:
```bash
npx expo build:ios
# or with EAS Build:
eas build --platform ios
```

For Android:
```bash
npx expo build:android
# or with EAS Build:
eas build --platform android
```

## Usage Guide

### 1. Create a Complex
Navigate to the **Complexes** tab and tap "Create Complex". Enter the name of the apartment complex.

### 2. Set Up Templates
Go to the **Register** tab:
1. Select your complex
2. Tap "Manage Templates"
3. Create a new template (e.g., "Standard 2BR")
4. Add areas (e.g., "Kitchen", "Living Room", "Bedroom 1")
5. Add items to each area (e.g., "Sink", "Cabinets", "Windows")
6. Toggle "Allow Multiple Photos" for items that may need extra documentation

### 3. Create Units
Still in the Register tab:
1. Tap "Manage Units"
2. Create units individually or use bulk creation
3. Assign templates to units

### 4. Conduct an Inspection
1. Go to **Complexes** tab
2. Select a complex, then a unit
3. Tap "Start Entry Inspection" or "Start Exit Inspection"
4. Confirm tenant and inspector names
5. Follow the guided capture flow:
   - Select condition level for each item
   - Take photos
   - Add comments if needed
6. Complete the inspection

### 5. Export Reports
From the unit detail screen:
- Export Entry Report (after completing entry inspection)
- Export Exit Report (after completing exit inspection)
- Export Comparative Report (after completing both)

## Condition Scale

The app uses a 5-level condition scale:

| Level | English | Portuguese |
|-------|---------|------------|
| 1 | New | Novo |
| 2 | Good | Bom |
| 3 | Fair | Regular |
| 4 | Worn | Desgastado |
| 5 | Damaged/Broken | Danificado/Quebrado |

## Settings

- **App Language**: Toggle between English and Portuguese (Brazil)
- **Report Language**: Independently set the language for PDF reports
- **Include Comments**: Enable/disable comments in reports
- **Page Size**: Choose between A4 and Letter format

## iOS Permissions

The app requires the following permissions on iOS:
- **Camera**: For taking inspection photos
- **Photo Library**: For accessing saved photos (if needed)

Add these to your `Info.plist` if building manually:
```xml
<key>NSCameraUsageDescription</key>
<string>This app needs access to your camera to take photos during inspections.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>This app needs access to your photos to attach images to inspections.</string>
```

## Android Permissions

The app requires:
- `CAMERA`
- `READ_EXTERNAL_STORAGE`
- `WRITE_EXTERNAL_STORAGE`

These are automatically configured in `app.json`.

## Data Storage

All data is stored locally on the device:
- **Database**: SQLite database at `inspection_app.db`
- **Photos**: Stored in the app's document directory under `/photos/`
- **Settings**: Stored using AsyncStorage

## Default Decisions Made

1. **Photo Compression**: Photos are automatically compressed to 80% quality and resized to max 1200px width to balance quality and storage
2. **Page Size Default**: A4 is the default page size for reports
3. **Multiple Photos**: By default, items allow multiple photos (can be changed per item)
4. **Comments in Reports**: Enabled by default

## Future Enhancements (Not Implemented)

- Cloud backup/sync
- Export database as ZIP backup
- Photo gallery for each item
- Offline map integration for complex locations
- Multi-user support with roles

## Troubleshooting

### Camera not working
- Ensure camera permissions are granted in device settings
- Try closing and reopening the app
- On iOS simulator, camera is not available - use a physical device

### PDF export fails
- Check that the device has sufficient storage
- Ensure all inspection items have been completed

### Database errors
- The app auto-migrates the database schema
- If issues persist, clear app data (will delete all inspections)

## License

MIT License

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting a pull request.

### Project description :
This is a stock management dashboard software that manages products (articles), stock, suppliers, factories, depots etc..

### Project techstack :
- Language : Typescript
- Frontend Frameworks : React + Vite + Tailwindcss + Shadcn
- Other Libraries : Zod for form validations, axios for http requests, Lucide react for icons

### Folder structure :
All the files and directories listed below are under the /src directory :
1. /pages :
This directory contains all the component pages used in the dashboard
2. /components :
This directory contains both shadcn components and custom components created for the project with subdirectories :
- modals : contains all modal components
- reusables : contains all the components re-used across the project
- ui : contains shadcn generated components
3. /hooks :
This directory contains shadcn hooks and custom hooks that take care of the state management, methods etc for each component
4. services :
contains files with declared functions that sends an http request using axios
5. store :
contains zustand store declarations
6. models :
contains typescript interface declarations for request bodies and entities in the project and also Zod schemas for form validations

7. App.tsx :
Contains router declaration and the main App component
8. main.tsx :
project entry point

### Archiecture :
Each component or page will have its own dedicated custom hook, that hook contains all the logic of the component,
The hook will use a function from the /services directory to execute api requests

Each component that involves api operations handles all errors by using the "StatusBanner" component and must handle loading times by disabling buttons and showing a spinner

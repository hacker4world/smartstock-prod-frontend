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

### Pages Archiecture :
Each component or page will have its own dedicated custom hook, that hook contains all the logic of the component,
The hook will use functions from the /services directory to execute api requests

Each component that involves api operations handles all errors by using the "StatusBanner" component and must handle loading times by disabling buttons and showing a spinner

Each page has :
- A table used to list entities related to the page with pagination (with the exception of Dépots et Unités page which displays everything in one go)
- Uses a modal with a form to create the entity
- Uses a modal to update/show all details of the entity with a switch on to toggle the possiblity of modifying data on or off
- Uses a modal to filter the entities, the modal contains a form with all possible filtering options, once submitted the modal disappears and filtering occurs (a statusbanner will be showed above the table to indicate that the list is filtered, with a reset button)
- Uses the confirm-delete modal when clicking on the delete action button in the table, once confirmed, the modal disappears and the entity is deleted and cleared from the list
- Has a search bar to search for entities
- Some pages also contain stat cards that shows the number of entities from each category, and some does not


### Modal architecture :
Each modal will contain a form validated by a zod schema and its own hook to handle all business logic and state
All models handle errors as follows :
- input format errors will be displayed by zod
- api errors will be displayed using the status banner component
All modals handle the loading state by showing a spinner on the submit button and disabling other buttons
Once a request is successful (ex creation, modification), the modal closes and displays a toast indicating the operation is successful.

# diantech | Product Showcase

A modern, premium product showcase website for DianTech PH. 
Built with vanilla HTML/CSS/JS, Tailwind CSS, and Express.

## 🚀 Features
- **Interactive 3D Hero:** CSS-driven 3D laptop with floating particles.
- **Product Catalog:** Dynamic product grid with filtering (Laptops vs. NFC Cards) and search.
- **Featured Spotlight:** Auto-rotating carousel for top products.
- **Video Updates:** Auto-loading Facebook/Instagram embeds for social proof.
- **Inquiry System:** Direct deep-links to Facebook Messenger and Instagram DMs for every product.
- **Premium Animations:** Scroll-reveal pop-outs, magnetic buttons, and custom loading screen.

## 🛠️ Development
To run the project locally:
1. `npm install`
2. `npm run dev` (Starts the Express server at `http://localhost:3000`)
3. `npm run css:watch` (Compiles Tailwind CSS changes in real-time)

## 📦 Deployment (Vercel)
This project is pre-configured for Vercel.
1. Push the code to a GitHub repository.
2. Import the repository in Vercel.
3. Set the Framework Preset to **Other**.
4. Deploy! Vercel will automatically serve the `public` folder using `vercel.json`.

## 📝 Updating Products
To add or edit products, open `public/index.html` and scroll to the `const PRODUCTS = [...]` array. Duplicate an object, update the `name`, `price`, and `specs`, and add the image to `public/assets/images/products/`.

## 🔗 Social Links
The site pulls social links from the `CONFIG` object inside `public/index.html`. Update the `pageUrl` and `inquiryBase` to change the destination.
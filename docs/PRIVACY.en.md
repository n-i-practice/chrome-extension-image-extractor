# Image Extractor Privacy Policy

Created: October 16, 2026

Updated: November 5, 2026

[日本語](PRIVACY.md)

Image Extractor (the “Extension”) is a Chrome extension that extracts images from web pages and displays them in a list and an enlarged view.

## Information handled and its purposes

The Extension obtains image URLs from the page on which you click the extension icon and uses them to extract, display, and filter images. It uses the source page URL to resolve relative image URLs into absolute URLs. The image list stores the resulting image URLs. The Extension has no feature that separately saves source page URLs as browsing history.

Turning on Continuous collection in the viewer monitors element additions, attribute changes, and similar changes in the source page on which you clicked the icon. The Extension rechecks image URLs and adds them to the same list. Turning it off stops monitoring and additions. It is off by default. If you save it as on with Save settings, collection also starts in new lists opened by your next icon clicks. Collection continues through SPA URL changes that keep the same underlying document. It stops when the source page reloads, navigates to a different document, or closes, the last viewer tab for the list closes or navigates away, the list reaches its 1,500-image limit, or another stopping condition occurs.

The Extension also handles image dimensions, temporary identifiers needed to manage image lists (a random ID for each list, viewer and source tab IDs, the source document ID, associations between tabs and lists, and a delivery token), image counts, collection state and stop reasons, the display language, and saved list settings. These identifiers are used to manage list retention and deletion, identify the monitored page, and reject delayed deliveries. The display language is determined by your browser settings and your selection.

The Extension does not automatically collect images from pages you have not activated it on, or collect your entire browsing history.

## Storage and deletion

Image URLs and list management information are stored temporarily in the browser's session storage for the Extension. The Extension performs deletion when the last viewer tab displaying the list closes or navigates away. If temporary data remains because deletion fails, processing is interrupted, or a similar issue occurs, it is cleared when the browser exits and restarts.

Image dimensions and display state are also used temporarily. Your display language and the minimum width, minimum height, Hide SVG, Hide GIF, and Continuous collection on/off preferences saved with Save settings are kept in the browser's local extension storage (`chrome.storage.local`) for future use, including after browser restarts. Saved list settings contain no image URLs or source page URLs. You can change and save these settings again in the viewer. Automatic stops do not overwrite the saved on/off preference. Uninstalling the Extension removes its stored data.

Chrome manages any cache and browsing history it saves separately from the Extension's temporary data. The Extension does not perform any operation to delete them when you close the viewer. What Chrome records when loading images or using the viewer depends on Chrome's behavior and settings. The Extension does not persistently save image files to its own storage location.

## Network requests when displaying images

Displaying externally hosted images sends requests to their hosts. These hosts may be on domains different from the source page. Image URLs, IP addresses, and other network request information are sent to the image hosts.

Because the browser retrieves images, it may automatically send cookies for the destination according to the browser's behavior and settings and the destination's conditions. The Extension has no feature that reads and collects cookies.

## Transmission to the developer and use of information

The Extension has no feature that sends the information it obtains to the developer's server, and includes no usage analytics or advertising system. Information is used to extract and view images and to manage the necessary settings and image lists. It is not sold or used for personalized advertising, credit assessment, or lending decisions.

The handling of user data complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting-user-privacy), including its Limited Use requirements.

## Optional support through Ko-fi

Clicking the support button opens the [Ko-fi page](https://ko-fi.com/F8U228LZP5) in a separate tab. Displaying the button alone does not contact Ko-fi, and the Extension does not send extracted image URLs or list management information to the support page. Features are available regardless of whether you contribute.

After you open the support page, the terms and privacy policies of Ko-fi and the payment service apply. Information provided to the developer in connection with a contribution is also governed by those services' policies. The Extension does not obtain card details or payment authentication information within the Extension.

## Contact

For questions about data handling, contact the project through [GitHub Issues](https://github.com/n-i-practice/chrome-extension-image-extractor/issues).

A GitHub account is required to post. Issues are public, so do not include personal information, credentials, or private page URLs or images.

## Policy changes

If data handling changes, this policy will be updated. The changes and the updated date will be reflected on the published policy page.
